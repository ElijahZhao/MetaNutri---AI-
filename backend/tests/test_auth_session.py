"""End-to-end auth session tests backed by an in-memory SQLite database.

These cover the database-backed revocation/session store: logout must invalidate
existing access tokens even after the request finishes, and refresh tokens must
rotate exactly once.
"""

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app.db.session import Base, get_db
from app.main import app

TEST_DB_URL = "sqlite+aiosqlite://"


@pytest.fixture
async def auth_client():
    engine = create_async_engine(
        TEST_DB_URL,
        poolclass=StaticPool,
        connect_args={"check_same_thread": False},
    )
    session_factory = async_sessionmaker(engine, expire_on_commit=False, autoflush=False)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async def _get_db():
        async with session_factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_db] = _get_db
    try:
        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="https://test"
        ) as client:
            yield client
    finally:
        app.dependency_overrides.pop(get_db, None)
        await engine.dispose()


async def _register_and_login(client: AsyncClient, username: str) -> None:
    register = await client.post(
        "/api/auth/register",
        json={
            "username": username,
            "email": f"{username}@example.com",
            "password": "Passw0rd!",
        },
    )
    assert register.status_code == 201, register.text
    login = await client.post(
        "/api/auth/login",
        json={"username": username, "password": "Passw0rd!"},
    )
    assert login.status_code == 200, login.text


async def test_logout_revokes_access_token(auth_client: AsyncClient):
    await _register_and_login(auth_client, "logout-user")
    access = auth_client.cookies.get("metanutri_access")
    assert access

    logout = await auth_client.post("/api/auth/logout")
    assert logout.status_code == 200

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="https://test",
        cookies={"metanutri_access": access},
    ) as replay:
        response = await replay.get("/api/users/me")
    assert response.status_code == 401


async def test_refresh_token_rotates_and_old_token_is_rejected(auth_client: AsyncClient):
    await _register_and_login(auth_client, "refresh-user")
    first_refresh = auth_client.cookies.get("metanutri_refresh")
    assert first_refresh

    refreshed = await auth_client.post("/api/auth/refresh")
    assert refreshed.status_code == 200, refreshed.text
    second_refresh = auth_client.cookies.get("metanutri_refresh")
    assert second_refresh and second_refresh != first_refresh

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="https://test",
        cookies={"metanutri_refresh": first_refresh},
    ) as replay:
        response = await replay.post("/api/auth/refresh")
    assert response.status_code == 401
