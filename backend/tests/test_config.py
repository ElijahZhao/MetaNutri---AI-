"""Unit tests for app.core.config.Settings derived properties."""

import os
import subprocess
import sys
from pathlib import Path

from app.core.config import Settings


def test_cors_origins_splits_and_trims():
    settings = Settings(CORS_ORIGINS=" https://a.example , http://localhost:3000 ,")
    assert settings.cors_origins == ["https://a.example", "http://localhost:3000"]


def test_cors_origins_empty_by_default():
    settings = Settings(CORS_ORIGINS="")
    assert settings.cors_origins == []


def test_postgres_url_is_rewritten_to_asyncpg():
    settings = Settings(DATABASE_URL="postgresql://u:p@h:5432/db")
    assert settings.SQLALCHEMY_DATABASE_URL == "postgresql+asyncpg://u:p@h:5432/db"


def test_postgres_scheme_alias_is_rewritten():
    settings = Settings(DATABASE_URL="postgres://u:p@h:5432/db")
    assert settings.SQLALCHEMY_DATABASE_URL == "postgresql+asyncpg://u:p@h:5432/db"


def test_sqlite_url_is_left_alone():
    settings = Settings(DATABASE_URL="sqlite+aiosqlite:///./x.db")
    assert settings.SQLALCHEMY_DATABASE_URL == "sqlite+aiosqlite:///./x.db"


def test_default_secret_fails_closed_in_production():
    env = os.environ.copy()
    env.update(
        {
            "APP_ENV": "production",
            "SECRET_KEY": "super-secret-key-change-in-production",
        }
    )
    env.pop("ALLOW_DEFAULT_SECRET_KEY", None)
    env.pop("RENDER", None)

    result = subprocess.run(
        [sys.executable, "-c", "import app.core.config"],
        cwd=Path(__file__).resolve().parents[1],
        env=env,
        capture_output=True,
        text=True,
    )

    assert result.returncode != 0
    assert "Refusing to start with the default SECRET_KEY" in result.stderr


def test_default_sqlite_fails_closed_in_production():
    env = os.environ.copy()
    env.update(
        {
            "APP_ENV": "production",
            "SECRET_KEY": "a-strong-test-secret-value",
            "DATABASE_URL": "sqlite+aiosqlite:///./metanutri.db",
        }
    )
    env.pop("ALLOW_DEFAULT_SECRET_KEY", None)
    env.pop("ALLOW_SQLITE_IN_PRODUCTION", None)
    env.pop("RENDER", None)

    result = subprocess.run(
        [sys.executable, "-c", "import app.core.config"],
        cwd=Path(__file__).resolve().parents[1],
        env=env,
        capture_output=True,
        text=True,
    )

    assert result.returncode != 0
    assert "default SQLite database" in result.stderr
