import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import bearer_scheme, get_current_user, revoke_token
from app.core.security import create_access_token, hash_password, verify_password
from app.db import get_db
from app.models import User, UserRole
from app.schemas import (
    CitizenRegistration,
    LoginRequest,
    LogoutResponse,
    TokenResponse,
    UserResponse,
)

router = APIRouter(prefix="/auth", tags=["authentication"])


def serialize_user(user: User) -> UserResponse:
    return UserResponse(id=str(user.id), full_name=user.full_name, email=user.email, role=user.role)


@router.post("/citizen/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register_citizen(payload: CitizenRegistration, database: Session = Depends(get_db)) -> TokenResponse:
    user = User(
        full_name=payload.full_name.strip(),
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=UserRole.CITIZEN,
    )
    database.add(user)
    try:
        database.commit()
    except IntegrityError:
        database.rollback()
        raise HTTPException(status_code=409, detail="An account with this email already exists") from None
    database.refresh(user)
    return TokenResponse(access_token=create_access_token(str(user.id), user.role), user=serialize_user(user))


def login_as(payload: LoginRequest, expected_role: UserRole, database: Session) -> TokenResponse:
    user = database.scalar(select(User).where(User.email == payload.email.strip().lower()))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    if user.role != expected_role:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Use the correct portal for this account")
    return TokenResponse(access_token=create_access_token(str(user.id), user.role), user=serialize_user(user))


@router.post("/citizen/login", response_model=TokenResponse)
def citizen_login(payload: LoginRequest, database: Session = Depends(get_db)) -> TokenResponse:
    return login_as(payload, UserRole.CITIZEN, database)


@router.post("/government/login", response_model=TokenResponse)
def government_login(payload: LoginRequest, database: Session = Depends(get_db)) -> TokenResponse:
    return login_as(payload, UserRole.GOVERNMENT, database)


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return serialize_user(current_user)


@router.post("/logout", response_model=LogoutResponse)
def logout(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    current_user: User = Depends(get_current_user),
    database: Session = Depends(get_db),
) -> LogoutResponse:
    del current_user
    if credentials is None:  # Kept for static type narrowing; get_current_user already rejects this case.
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    try:
        revoke_token(credentials.credentials, database)
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from None
    return LogoutResponse(message="Logged out successfully")
