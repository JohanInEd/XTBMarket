"""Auth application service — orchestrates registration, login and token rotation.

Framework-agnostic: it depends only on repositories and core security helpers,
never on FastAPI. That keeps the business rules unit-testable and portable if the
module is later extracted into its own service (PLAN.md AD-01).
"""

from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import settings
from ....core.exceptions import AuthenticationError, ConflictError
from ....core.security import (
    create_access_token,
    generate_refresh_token,
    hash_password,
    hash_refresh_token,
    refresh_token_expiry,
    verify_password,
)
from ..domain.enums import RoleName
from ..infrastructure.models import AuditLog, RefreshToken, User
from ..infrastructure.repository import (
    RefreshTokenRepository,
    RoleRepository,
    UserRepository,
)
from .schemas import RegisterRequest


@dataclass(slots=True)
class IssuedTokens:
    access_token: str
    refresh_token: str
    expires_in: int


class AuthService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.users = UserRepository(session)
        self.roles = RoleRepository(session)
        self.tokens = RefreshTokenRepository(session)

    async def register(self, data: RegisterRequest) -> User:
        email = data.email.lower()
        if await self.users.get_by_email(email):
            raise ConflictError("An account with this email already exists.")

        user = User(
            email=email,
            hashed_password=hash_password(data.password),
            full_name=data.full_name,
        )
        user.roles.append(await self.roles.get_or_create(RoleName.user))
        self.users.add(user)
        await self.session.flush()

        self.session.add(AuditLog(user_id=user.id, action="auth.register"))
        await self.session.commit()
        await self.session.refresh(user)
        return user

    async def authenticate(self, email: str, password: str) -> User:
        user = await self.users.get_by_email(email)
        # Verify against the stored hash even when the user is missing would be
        # ideal to equalize timing; kept simple here — a constant-time dummy
        # verify is a Phase-5 hardening item.
        if user is None or not verify_password(password, user.hashed_password):
            raise AuthenticationError("Email or password is incorrect.")
        if not user.is_active:
            raise AuthenticationError("This account is inactive.")
        return user

    def _issue(self, user: User) -> IssuedTokens:
        roles = [role.name for role in user.roles]
        access = create_access_token(
            user.id, extra_claims={"email": user.email, "roles": roles}
        )
        refresh_plain = generate_refresh_token()
        self.tokens.add(
            RefreshToken(
                user_id=user.id,
                token_hash=hash_refresh_token(refresh_plain),
                expires_at=refresh_token_expiry(),
            )
        )
        return IssuedTokens(
            access_token=access,
            refresh_token=refresh_plain,
            expires_in=settings.access_token_expire_minutes * 60,
        )

    async def issue_tokens(self, user: User) -> IssuedTokens:
        tokens = self._issue(user)
        await self.session.commit()
        return tokens

    async def rotate(self, refresh_plain: str) -> IssuedTokens:
        existing = await self.tokens.get_valid(hash_refresh_token(refresh_plain))
        if existing is None:
            raise AuthenticationError("Invalid or expired refresh token.")

        self.tokens.revoke(existing)
        user = await self.users.get_by_id(existing.user_id)
        if user is None or not user.is_active:
            raise AuthenticationError("User is no longer active.")

        tokens = self._issue(user)
        await self.session.commit()
        return tokens

    async def logout(self, refresh_plain: str) -> None:
        token = await self.tokens.find(hash_refresh_token(refresh_plain))
        if token is not None and token.revoked_at is None:
            self.tokens.revoke(token)
            await self.session.commit()
