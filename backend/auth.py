"""
auth.py
-------
JWT authentication and role-based access control.

Credentials are stored in the database (users table), NOT in .env.
Only SECRET_KEY and TOKEN_EXPIRY_HOURS are read from the environment.

Roles:
  admin    — full access
  employee — restricted access (no CSV upload, no exports, no admin-only routes)
"""

from __future__ import annotations

import logging
import os
from datetime import datetime, timedelta, timezone
from typing import Annotated

from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from passlib.context import CryptContext

from database import get_user_by_username

load_dotenv()

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Configuration — only these two come from .env
# ---------------------------------------------------------------------------

SECRET_KEY: str = os.getenv(
    "SECRET_KEY", "HindalcoHirakudCPP2024SecretKeyChangeThis"
)
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS: int = int(os.getenv("TOKEN_EXPIRY_HOURS", "8"))

# ---------------------------------------------------------------------------
# Password hashing — passlib CryptContext with bcrypt
# ---------------------------------------------------------------------------

_pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")


def _verify_password(plain: str, hashed: str) -> bool:
    """Return True when *plain* matches the bcrypt *hashed* string."""
    try:
        return _pwd_ctx.verify(plain, hashed)
    except Exception:
        return False


# ---------------------------------------------------------------------------
# Token utilities
# ---------------------------------------------------------------------------


def create_access_token(data: dict) -> str:
    """
    Encode a JWT that expires in ACCESS_TOKEN_EXPIRE_HOURS hours.
    *data* must contain at minimum: sub (username) and role.
    """
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    to_encode["exp"] = expire
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def verify_token(token: str) -> dict:
    """
    Decode and validate a JWT.
    Raises HTTPException 401 if the token is expired or malformed.
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        if payload.get("sub") is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token: missing subject.",
            )
        return payload
    except JWTError as exc:
        logger.warning("JWT verification failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
        )


def decode_token_silent(token: str) -> dict | None:
    """
    Like verify_token but returns None instead of raising.
    Used by the access-logging middleware where a missing/bad token
    should not abort the request.
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload if payload.get("sub") else None
    except Exception:
        return None


# ---------------------------------------------------------------------------
# User authentication (reads from database)
# ---------------------------------------------------------------------------


async def authenticate_user(username: str, password: str) -> dict | None:
    """
    Look up *username* in the database and verify *password* against the
    stored bcrypt hash.  Returns the user dict on success, None on failure.
    """
    user = await get_user_by_username(username)
    if user is None:
        return None
    if not _verify_password(password, user["password"]):
        return None
    return user


# ---------------------------------------------------------------------------
# FastAPI dependencies
# ---------------------------------------------------------------------------

_security = HTTPBearer()


async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(_security)],
) -> dict:
    """
    Validate the Bearer token and return the decoded payload.
    Raises 401 if missing or invalid.
    """
    return verify_token(credentials.credentials)


async def require_admin(
    current_user: Annotated[dict, Depends(get_current_user)],
) -> dict:
    """
    Raise 403 unless the authenticated user has the 'admin' role.
    """
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required.",
        )
    return current_user
