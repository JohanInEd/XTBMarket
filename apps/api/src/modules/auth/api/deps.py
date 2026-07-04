"""Auth FastAPI dependencies: current-user resolution and RBAC guards."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Annotated

import jwt
from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import settings
from ....core.database import get_db
from ....core.exceptions import AuthenticationError, PermissionDeniedError
from ....core.security import decode_access_token
from ..application.service import AuthService
from ..infrastructure.models import User
from ..infrastructure.repository import UserRepository

# Points at the OAuth2 password endpoint so Swagger's "Authorize" button works.
oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.api_v1_prefix}/auth/token", auto_error=False
)


def get_auth_service(db: Annotated[AsyncSession, Depends(get_db)]) -> AuthService:
    return AuthService(db)


async def get_current_user(
    token: Annotated[str | None, Depends(oauth2_scheme)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> User:
    if not token:
        raise AuthenticationError("Not authenticated.")
    try:
        payload = decode_access_token(token)
    except jwt.PyJWTError as exc:  # expired / invalid signature / malformed
        raise AuthenticationError("Invalid or expired token.") from exc

    if payload.get("type") != "access":
        raise AuthenticationError("Invalid token type.")

    user_id = payload.get("sub")
    user = await UserRepository(db).get_by_id(user_id) if user_id else None
    if user is None or not user.is_active:
        raise AuthenticationError("User not found or inactive.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_roles(*required: str) -> Callable[[User], Awaitable[User]]:
    """Dependency factory enforcing that the user has at least one of ``required``."""

    async def _guard(user: CurrentUser) -> User:
        if not {role.name for role in user.roles}.intersection(required):
            raise PermissionDeniedError(
                f"Requires one of roles: {', '.join(required)}."
            )
        return user

    return _guard
