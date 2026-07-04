"""User self-service routes: current user and investment profile."""

from __future__ import annotations

from enum import Enum
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ...auth.api.deps import CurrentUser
from ...auth.application.schemas import UserRead
from ..application.schemas import ProfileRead, ProfileUpdate
from ..infrastructure.models import UserProfile

router = APIRouter(prefix="/users", tags=["users"])

DbDep = Annotated[AsyncSession, Depends(get_db)]


async def _get_or_create_profile(db: AsyncSession, user_id: str) -> UserProfile:
    result = await db.execute(
        select(UserProfile).where(UserProfile.user_id == user_id)
    )
    profile = result.scalar_one_or_none()
    if profile is None:
        profile = UserProfile(user_id=user_id)
        db.add(profile)
        await db.commit()
        await db.refresh(profile)
    return profile


@router.get("/me", response_model=UserRead, summary="Current authenticated user")
async def me(user: CurrentUser) -> UserRead:
    return UserRead.from_user(user)


@router.get(
    "/me/profile", response_model=ProfileRead, summary="Get investment profile"
)
async def get_profile(user: CurrentUser, db: DbDep) -> ProfileRead:
    profile = await _get_or_create_profile(db, user.id)
    return ProfileRead.model_validate(profile)


@router.put(
    "/me/profile", response_model=ProfileRead, summary="Update investment profile"
)
async def update_profile(
    data: ProfileUpdate, user: CurrentUser, db: DbDep
) -> ProfileRead:
    profile = await _get_or_create_profile(db, user.id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(profile, field, value.value if isinstance(value, Enum) else value)
    await db.commit()
    await db.refresh(profile)
    return ProfileRead.model_validate(profile)
