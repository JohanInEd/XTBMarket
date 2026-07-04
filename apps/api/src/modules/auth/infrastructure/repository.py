"""Data-access for the auth module. Repositories own SQL; services own rules."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..domain.enums import RoleName
from .models import RefreshToken, Role, User


class UserRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_by_email(self, email: str) -> User | None:
        result = await self.session.execute(
            select(User).where(User.email == email.lower())
        )
        return result.scalar_one_or_none()

    async def get_by_id(self, user_id: str) -> User | None:
        result = await self.session.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()

    def add(self, user: User) -> None:
        self.session.add(user)


class RoleRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_or_create(self, name: RoleName) -> Role:
        result = await self.session.execute(
            select(Role).where(Role.name == name.value)
        )
        role = result.scalar_one_or_none()
        if role is None:
            role = Role(name=name.value)
            self.session.add(role)
            await self.session.flush()
        return role


class RefreshTokenRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    def add(self, token: RefreshToken) -> None:
        self.session.add(token)

    async def get_valid(self, token_hash: str) -> RefreshToken | None:
        """Return a token that is neither revoked nor expired (DB-clock compare)."""
        result = await self.session.execute(
            select(RefreshToken).where(
                RefreshToken.token_hash == token_hash,
                RefreshToken.revoked_at.is_(None),
                RefreshToken.expires_at > func.now(),
            )
        )
        return result.scalar_one_or_none()

    async def find(self, token_hash: str) -> RefreshToken | None:
        result = await self.session.execute(
            select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        )
        return result.scalar_one_or_none()

    @staticmethod
    def revoke(token: RefreshToken) -> None:
        from datetime import UTC

        token.revoked_at = datetime.now(UTC)
