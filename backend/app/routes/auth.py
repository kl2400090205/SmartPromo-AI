import os

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User
from ..schemas import AuthSessionOut, AuthUserOut, LoginRequest
from ..services.authentication import (
    ACCESS_COOKIE_NAME,
    create_access_token,
    get_current_user,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
INVALID_LOGIN_MESSAGE = "Invalid credentials or incorrect role selected."


@router.post("/login", response_model=AuthUserOut, summary="Authenticate with email, password and role")
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(func.lower(User.email) == payload.email).first()
    if (
        not user
        or not user.is_active
        or user.role != payload.role
        or not verify_password(payload.password, user.password_hash)
    ):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=INVALID_LOGIN_MESSAGE)

    token, max_age = create_access_token(user)
    same_site = os.getenv("AUTH_COOKIE_SAMESITE", "lax").lower()
    secure_cookie = os.getenv("AUTH_COOKIE_SECURE", "false").lower() == "true"
    if same_site == "none" and not secure_cookie:
        raise RuntimeError("AUTH_COOKIE_SECURE=true is required when AUTH_COOKIE_SAMESITE=none")
    response.set_cookie(
        key=ACCESS_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=secure_cookie,
        samesite=same_site,
        max_age=max_age,
        path="/",
    )
    return user


@router.get("/me", response_model=AuthUserOut, summary="Get the authenticated user's profile")
def current_profile(user: User = Depends(get_current_user)):
    return user


@router.get("/session", response_model=AuthSessionOut, summary="Check whether a browser session is authenticated")
def session_status(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
    except HTTPException as error:
        if error.status_code != status.HTTP_401_UNAUTHORIZED:
            raise
        return {"user": None}
    return {"user": user}


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT, summary="Clear the authentication cookie")
def logout(response: Response):
    response.delete_cookie(
        key=ACCESS_COOKIE_NAME,
        path="/",
        httponly=True,
        secure=os.getenv("AUTH_COOKIE_SECURE", "false").lower() == "true",
        samesite=os.getenv("AUTH_COOKIE_SAMESITE", "lax").lower(),
    )
