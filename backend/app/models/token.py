from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, ForeignKey, String

from app.db.session import Base


class TokenState(Base):
    """Per-user revocation watermark.

    Access tokens issued before ``revoked_before`` are rejected. Stored in the
    database so logout and password changes survive process restarts; the old
    implementation kept this only in Redis/in-process memory.
    """

    __tablename__ = "token_state"

    user_id = Column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    revoked_before = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )


class RefreshSession(Base):
    """The single active refresh session for a user.

    Only a SHA-256 hash of the refresh token is stored, so a database leak does
    not hand out usable refresh tokens.
    """

    __tablename__ = "refresh_sessions"

    user_id = Column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    token_hash = Column(String(64), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
