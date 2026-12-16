import hashlib
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.token import RefreshSession, TokenState


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _as_utc(value: datetime) -> datetime:
    """SQLite drops tzinfo; treat stored naive datetimes as UTC."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


async def revoke_user_tokens(
    db: AsyncSession, user_id: str, when: Optional[datetime] = None
) -> None:
    """Invalidate every access token and the active refresh session for a user."""
    when = when or datetime.now(timezone.utc)
    state = await db.get(TokenState, user_id)
    if state is None:
        db.add(TokenState(user_id=user_id, revoked_before=when))
    else:
        state.revoked_before = when

    session = await db.get(RefreshSession, user_id)
    if session is not None:
        await db.delete(session)


async def save_refresh_session(
    db: AsyncSession, user_id: str, token: str, expires_at: datetime
) -> None:
    token_hash = hash_token(token)
    session = await db.get(RefreshSession, user_id)
    if session is None:
        db.add(
            RefreshSession(
                user_id=user_id, token_hash=token_hash, expires_at=expires_at
            )
        )
    else:
        session.token_hash = token_hash
        session.expires_at = expires_at


async def get_refresh_session(
    db: AsyncSession, user_id: str
) -> Optional[RefreshSession]:
    return await db.get(RefreshSession, user_id)


async def get_revoked_before(
    db: AsyncSession, user_id: str
) -> Optional[datetime]:
    state = await db.get(TokenState, user_id)
    if state is None:
        return None
    return _as_utc(state.revoked_before)
