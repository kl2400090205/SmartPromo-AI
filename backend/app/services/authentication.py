import os
import secrets
from datetime import datetime, timedelta, timezone
from functools import lru_cache

import jwt
from jwt.exceptions import InvalidTokenError
from fastapi import Depends, HTTPException, Request, status
from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User

ACCESS_COOKIE_NAME = "smartpromo_access_token"
JWT_ALGORITHM = "HS256"
PASSWORD_HASHER = PasswordHash.recommended()


@lru_cache(maxsize=1)
def jwt_secret() -> str:
    value = os.getenv("JWT_SECRET_KEY", "")
    if not value:
        if os.getenv("APP_ENV", "development").lower() == "production":
            raise RuntimeError("JWT_SECRET_KEY must be configured in production")
        value = secrets.token_urlsafe(48)
    if len(value) < 32:
        raise RuntimeError("JWT_SECRET_KEY must contain at least 32 characters")
    if os.getenv("APP_ENV", "development").lower() == "production" and value.startswith("local-demo-"):
        raise RuntimeError("Replace the local demo JWT_SECRET_KEY before production")
    return value


def hash_password(password: str) -> str:
    return PASSWORD_HASHER.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return PASSWORD_HASHER.verify(password, password_hash)


def create_access_token(user: User) -> tuple[str, int]:
    lifetime = int(os.getenv("ACCESS_TOKEN_MINUTES", "60"))
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=lifetime)
    token = jwt.encode(
        {"sub": str(user.id), "iat": datetime.now(timezone.utc), "exp": expires_at},
        jwt_secret(),
        algorithm=JWT_ALGORITHM,
    )
    return token, lifetime * 60


def get_current_user(
    request: Request,
    db: Session = Depends(get_db),
) -> User:
    token = request.cookies.get(ACCESS_COOKIE_NAME)
    authorization = request.headers.get("Authorization", "")
    if not token and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = jwt.decode(token, jwt_secret(), algorithms=[JWT_ALGORITHM])
        user_id = int(payload["sub"])
    except (InvalidTokenError, KeyError, TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None
    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or inactive account",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def require_roles(*allowed_roles: str):
    def role_dependency(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource",
            )
        return user

    return role_dependency


def ensure_store_access(user: User, store_id: str | None) -> None:
    if user.role != "admin" and (not user.store_id or user.store_id != store_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found",
        )
