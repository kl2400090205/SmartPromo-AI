from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Customer, User
from ..schemas import AuthUserOut, UserCreate, UserRoleUpdate
from ..services.authentication import hash_password, require_roles

router = APIRouter(prefix="/api/users", tags=["User management"])
admin_only = require_roles("admin")


@router.get("", response_model=list[AuthUserOut], summary="List users (administrators only)")
def list_users(
    _admin: User = Depends(admin_only),
    db: Session = Depends(get_db),
):
    return db.query(User).order_by(User.name).all()


@router.post("", response_model=AuthUserOut, status_code=status.HTTP_201_CREATED, summary="Create a user")
def create_user(
    payload: UserCreate,
    _admin: User = Depends(admin_only),
    db: Session = Depends(get_db),
):
    if db.query(User).filter(func.lower(User.email) == payload.email).first():
        raise HTTPException(status_code=409, detail="A user with this email already exists")
    if payload.customer_id and not db.get(Customer, payload.customer_id):
        raise HTTPException(status_code=404, detail="Customer profile not found")
    user = User(
        email=payload.email,
        name=payload.name.strip(),
        password_hash=hash_password(payload.password),
        role=payload.role,
        store_id=payload.store_id.strip() if payload.store_id else None,
        customer_id=payload.customer_id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.patch("/{user_id}/role", response_model=AuthUserOut, summary="Update a user's role and assignment")
def update_user_role(
    user_id: int,
    payload: UserRoleUpdate,
    admin: User = Depends(admin_only),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == admin.id:
        raise HTTPException(status_code=409, detail="Administrators cannot change their own role")
    if payload.customer_id and not db.get(Customer, payload.customer_id):
        raise HTTPException(status_code=404, detail="Customer profile not found")
    user.role = payload.role
    user.store_id = payload.store_id.strip() if payload.store_id else None
    user.customer_id = payload.customer_id
    db.commit()
    db.refresh(user)
    return user
