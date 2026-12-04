from collections.abc import Callable
from datetime import UTC, datetime
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db import get_db
from app.models import RevokedToken, User, UserRole

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    database: Session = Depends(get_db),
) -> User:
    unauthorized = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")
    if credentials is None:
        raise unauthorized
    try:
        claims = jwt.decode(credentials.credentials, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        user_id = claims["sub"]
        jti = claims["jti"]
    except (jwt.InvalidTokenError, KeyError):
        raise unauthorized from None
    if database.get(RevokedToken, jti) is not None:
        raise unauthorized
    try:
        user = database.get(User, UUID(user_id))
    except ValueError:
        raise unauthorized from None
    if user is None:
        raise unauthorized
    return user


def require_role(role: UserRole) -> Callable[[User], User]:
    def dependency(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role != role:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
        return current_user

    return dependency


def revoke_token(token: str, database: Session) -> None:
    claims = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
    expires_at = datetime.fromtimestamp(claims["exp"], UTC)
    database.add(RevokedToken(jti=claims["jti"], expires_at=expires_at))
    database.commit()
