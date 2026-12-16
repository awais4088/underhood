"""Password hashing (Argon2) and JWTs (HS256). See docs/AUTH.md.

Access tokens are stateless and short-lived. Refresh tokens carry a `jti` that is stored in
`auth_sessions`, so they can be revoked and rotated.
"""

import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta
from functools import lru_cache

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from app.core.config import Settings
from app.core.db import utcnow

ALGORITHM = "HS256"
ACCESS, REFRESH = "access", "refresh"
REQUIRED_CLAIMS = ["sub", "type", "iat", "exp"]

_hasher = PasswordHasher()  # tests swap in a cheaper one (tests/conftest.py)


# ---------------------------------------------------------------- passwords


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    try:
        return _hasher.verify(password_hash, password)
    except (VerificationError, InvalidHashError):
        return False


def needs_rehash(password_hash: str) -> bool:
    """True when the hash was made with older Argon2 parameters."""
    return _hasher.check_needs_rehash(password_hash)


@lru_cache
def _dummy_hash() -> str:
    return _hasher.hash(secrets.token_urlsafe(16))


def burn_password_check(password: str) -> None:
    """Do the work of a real check for an unknown email, so response time doesn't reveal which emails
    have an account."""
    verify_password(_dummy_hash(), password)


# ---------------------------------------------------------------- tokens


class TokenError(Exception):
    """The token is malformed, has a bad signature or the wrong type."""


class TokenExpired(TokenError):  # noqa: N818  (an outcome, not a failure of our code)
    pass


@dataclass(frozen=True)
class TokenClaims:
    user_id: int
    type: str
    expires_at: datetime
    jti: str | None = None


def create_access_token(user_id: int, settings: Settings, now: datetime | None = None) -> str:
    now = now or utcnow()
    payload = {
        "sub": str(user_id),
        "type": ACCESS,
        "iat": now,
        "exp": now + timedelta(minutes=settings.access_token_minutes),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=ALGORITHM)


def create_refresh_token(user_id: int, settings: Settings, now: datetime | None = None) -> TokenClaims:
    """A new refresh token's claims; encode them with `encode_refresh_token`."""
    now = now or utcnow()
    return TokenClaims(
        user_id=user_id,
        type=REFRESH,
        expires_at=now + timedelta(days=settings.refresh_token_days),
        jti=secrets.token_urlsafe(24),
    )


def encode_refresh_token(claims: TokenClaims, settings: Settings, now: datetime | None = None) -> str:
    payload = {
        "sub": str(claims.user_id),
        "type": REFRESH,
        "jti": claims.jti,
        "iat": now or utcnow(),
        "exp": claims.expires_at,
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=ALGORITHM)


def decode_token(token: str, expected_type: str, settings: Settings) -> TokenClaims:
    """Verify signature, expiry and type. Raises TokenExpired or TokenError."""
    required = [*REQUIRED_CLAIMS, "jti"] if expected_type == REFRESH else REQUIRED_CLAIMS
    try:
        payload = jwt.decode(
            token, settings.jwt_secret, algorithms=[ALGORITHM], options={"require": required}
        )
    except jwt.ExpiredSignatureError as exc:
        raise TokenExpired from exc
    except jwt.InvalidTokenError as exc:
        raise TokenError(str(exc)) from exc
    if payload.get("type") != expected_type:
        raise TokenError(f"expected a {expected_type} token")
    try:
        user_id = int(payload["sub"])
    except (TypeError, ValueError) as exc:
        raise TokenError("bad subject") from exc
    return TokenClaims(
        user_id=user_id,
        type=expected_type,
        expires_at=datetime.fromtimestamp(payload["exp"], tz=utcnow().tzinfo),
        jti=payload.get("jti"),
    )
