from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from datetime import datetime, timedelta, timezone
import secrets
import time

from app.db.session import get_db
from app.models.user import User
from app.schemas.user import (
    UserCreate, UserLogin, UserResponse, LoginResponse,
    ForgotPasswordRequest, ForgotPasswordResponse, ResetPasswordRequest,
)
from app.core.security import (
    get_password_hash,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
    ACCESS_TOKEN_COOKIE,
    REFRESH_TOKEN_COOKIE,
    ACCESS_TOKEN_TYPE,
    REFRESH_TOKEN_TYPE,
)
from app.core.config import settings
from app.core.rate_limit import client_ip as get_client_ip
from app.core.redis import (
    set_password_reset_token, get_password_reset_user_id, clear_password_reset_token,
)
from app.services.token_store import (
    get_refresh_session,
    hash_token,
    revoke_user_tokens,
    save_refresh_session,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])

# --- In-memory rate limiting for auth endpoints (brute-force protection) ---
# key: "<ip>:<username>" (login) -> list of monotonic timestamps
_LOGIN_ATTEMPTS = {}
_LOGIN_MAX_ATTEMPTS = 5          # max attempts per window
_LOGIN_WINDOW_SECONDS = 60       # window length
_LOGIN_BURST_MAX = 20            # overall burst cap per IP regardless of username
_LOGIN_BURST_WINDOW = 300
_IP_LOGIN_BURST = {}


def _prune_and_count(records, window: float, now: float):
    cutoff = now - window
    records = [t for t in records if t > cutoff]
    return records


def _prune_store(store: dict, window: float, now: float):
    """Bound the in-process auth counters so unique keys cannot grow forever."""
    if len(store) <= 10_000:
        return
    cutoff = now - window
    for key, records in list(store.items()):
        if not records or records[-1] <= cutoff:
            store.pop(key, None)


def _check_login_rate_limit(request: Request, username: str):
    now = time.monotonic()
    _prune_store(_LOGIN_ATTEMPTS, _LOGIN_WINDOW_SECONDS, now)
    _prune_store(_IP_LOGIN_BURST, _LOGIN_BURST_WINDOW, now)
    # Reuse the middleware helper so both limiters key off the real client IP
    # (x-forwarded-for / x-real-ip), not the proxy's address on Render/Vercel.
    client_ip = get_client_ip(request)

    # Overall burst guard per IP (prevents distributed username stuffing).
    burst = _prune_and_count(_IP_LOGIN_BURST.get(client_ip, []), _LOGIN_BURST_WINDOW, now)
    burst.append(now)
    _IP_LOGIN_BURST[client_ip] = burst
    if len(burst) > _LOGIN_BURST_MAX:
        raise HTTPException(status_code=429, detail="Too many login attempts. Please try again later.")

    key = f"{client_ip}:{username}"
    records = _prune_and_count(_LOGIN_ATTEMPTS.get(key, []), _LOGIN_WINDOW_SECONDS, now)
    records.append(now)
    _LOGIN_ATTEMPTS[key] = records
    if len(records) > _LOGIN_MAX_ATTEMPTS:
        raise HTTPException(status_code=429, detail="Too many failed attempts. Please try again later.")


def _record_success(request: Request, username: str):
    """Clear the brute-force counters for a successful login.

    The per-(ip, username) counter used to be left in place, so a caller who
    authenticated successfully five times inside the window was then locked out
    by the sixth request even though nothing had failed.
    """
    client_ip = get_client_ip(request)
    _LOGIN_ATTEMPTS.pop(f"{client_ip}:{username}", None)

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(user_in: UserCreate, request: Request, db: AsyncSession = Depends(get_db)):
    _check_login_rate_limit(request, f"register:{user_in.username}")
    result = await db.execute(
        select(User).where((User.email == user_in.email) | (User.username == user_in.username))
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Username or email already registered")

    user = User(
        email=user_in.email,
        username=user_in.username,
        password_hash=get_password_hash(user_in.password)
    )
    db.add(user)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Username or email already registered")
    await db.refresh(user)
    return user


def _cookie_kwargs() -> dict:
    kwargs = {
        "httponly": True,
        "secure": settings.COOKIE_SECURE,
        "samesite": settings.COOKIE_SAMESITE,
        "path": "/",
    }
    if settings.COOKIE_DOMAIN:
        kwargs["domain"] = settings.COOKIE_DOMAIN
    return kwargs


def _set_auth_cookies(response: Response, access_token: str, refresh_token: str) -> None:
    kwargs = _cookie_kwargs()
    response.set_cookie(
        ACCESS_TOKEN_COOKIE,
        access_token,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        **kwargs,
    )
    response.set_cookie(
        REFRESH_TOKEN_COOKIE,
        refresh_token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_MINUTES * 60,
        **kwargs,
    )


def _clear_auth_cookies(response: Response) -> None:
    kwargs = _cookie_kwargs()
    response.delete_cookie(ACCESS_TOKEN_COOKIE, **kwargs)
    response.delete_cookie(REFRESH_TOKEN_COOKIE, **kwargs)


def _unauthorized_with_cleared_cookies() -> JSONResponse:
    """401 that also expires the auth cookies.

    Raising HTTPException would discard cookie mutations, leaving a stale
    refresh cookie in the browser that the edge middleware would keep treating
    as a live session — an infinite /login <-> /dashboard redirect loop.
    """
    response = JSONResponse(
        status_code=status.HTTP_401_UNAUTHORIZED,
        content={"detail": "Could not validate credentials"},
    )
    _clear_auth_cookies(response)
    return response


async def _issue_session(response: Response, user: User, db: AsyncSession) -> LoginResponse:
    """Mint a new access/refresh pair and persist the refresh session."""
    access_token = create_access_token(
        data={"sub": str(user.id)},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    refresh_token = create_refresh_token(data={"sub": str(user.id)})
    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=settings.REFRESH_TOKEN_EXPIRE_MINUTES
    )

    await save_refresh_session(db, str(user.id), refresh_token, expires_at)
    _set_auth_cookies(response, access_token, refresh_token)
    return LoginResponse(expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60)


@router.post("/login", response_model=LoginResponse)
async def login(
    user_in: UserLogin,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    _check_login_rate_limit(request, user_in.username)
    result = await db.execute(select(User).where(User.username == user_in.username))
    user = result.scalar_one_or_none()
    if not user or not verify_password(user_in.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect username or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is inactive")

    _record_success(request, user_in.username)

    return await _issue_session(response, user, db)


@router.post("/refresh", response_model=LoginResponse)
async def refresh_session(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    """Exchange a valid refresh cookie for a fresh access/refresh pair.

    The refresh token is rotated on every use and must match the database-backed
    session, so a replayed (already rotated) token is rejected and the session is
    dropped. Keeping the session in the database means a restart no longer
    invalidates every user or revives logged-out tokens.
    """
    token = request.cookies.get(REFRESH_TOKEN_COOKIE)
    payload = decode_token(token, REFRESH_TOKEN_TYPE) if token else None
    if not payload:
        return _unauthorized_with_cleared_cookies()

    user_id = payload["sub"]
    stored = await get_refresh_session(db, user_id)
    if stored is None or stored.token_hash != hash_token(token):
        # Reuse of a rotated token means the session may be compromised: drop it.
        await revoke_user_tokens(db, user_id)
        return _unauthorized_with_cleared_cookies()

    expires_at = stored.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= datetime.now(timezone.utc):
        await revoke_user_tokens(db, user_id)
        return _unauthorized_with_cleared_cookies()

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        return _unauthorized_with_cleared_cookies()

    return await _issue_session(response, user, db)


@router.post("/logout")
async def logout(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    # Deliberately does not require a valid access token: an expired session must
    # still be able to clear its cookies. Idempotent by design.
    token = request.cookies.get(ACCESS_TOKEN_COOKIE)
    payload = decode_token(token, ACCESS_TOKEN_TYPE) if token else None

    if not payload:
        refresh = request.cookies.get(REFRESH_TOKEN_COOKIE)
        payload = decode_token(refresh, REFRESH_TOKEN_TYPE) if refresh else None

    if payload:
        # Revocation is a per-user watermark in the database, so it survives a
        # process restart and also invalidates tokens issued to other devices.
        await revoke_user_tokens(db, payload["sub"])

    _clear_auth_cookies(response)
    return {"message": "Successfully logged out"}


def _validate_password_strength(password: str):
    if len(password) < 8:
        raise HTTPException(status_code=422, detail="New password must be at least 8 characters")
    has_letter = any(c.isalpha() for c in password)
    has_digit = any(c.isdigit() for c in password)
    if not (has_letter and has_digit):
        raise HTTPException(status_code=422, detail="New password must contain both letters and numbers")


def _frontend_base() -> str:
    import os
    return os.getenv("FRONTEND_URL", "").rstrip("/")


@router.post("/forgot-password", response_model=ForgotPasswordResponse)
async def forgot_password(
    req: ForgotPasswordRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    # Reuse the login rate limiter to blunt password-reset spam / email probing.
    _check_login_rate_limit(request, f"forgot:{req.email}")

    token = secrets.token_urlsafe(32)
    message = "If an account exists for that email, a password reset token has been issued."

    result = await db.execute(select(User).where(User.email == req.email))
    user = result.scalar_one_or_none()

    if user:
        set_password_reset_token(token, str(user.id))
        # The response is identical whether or not the email exists, so it does
        # not leak which emails are registered. The token is only echoed back
        # when explicitly enabled for local development (no mail service); in
        # production it must travel over a real email channel instead. Never
        # return it unconditionally: that lets anyone reset any known account.
        if settings.PASSWORD_RESET_RETURN_TOKEN:
            base = _frontend_base()
            reset_url = f"{base}/forgot-password?token={token}" if base else None
            return ForgotPasswordResponse(
                message=message, reset_token=token, reset_url=reset_url
            )

    return ForgotPasswordResponse(message=message)


@router.post("/reset-password")
async def reset_password(
    req: ResetPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    _validate_password_strength(req.new_password)

    user_id = get_password_reset_user_id(req.token)
    if not user_id:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        clear_password_reset_token(req.token)
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")

    user.password_hash = get_password_hash(req.new_password)
    await db.commit()

    # Token is single-use and all existing sessions are invalidated.
    clear_password_reset_token(req.token)
    await revoke_user_tokens(db, str(user.id))
    await db.commit()
    return {"message": "Password has been reset. You can now log in."}
