"""User profile ORM model (risk appetite, experience, horizon preferences)."""

from __future__ import annotations

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from ....core.database import Base, TimestampMixin
from ..domain.enums import ExperienceLevel, InvestmentHorizon, RiskProfile


class UserProfile(TimestampMixin, Base):
    __tablename__ = "user_profiles"

    # One-to-one with users; user_id is both PK and FK.
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    risk_profile: Mapped[str] = mapped_column(
        String(20), default=RiskProfile.moderate.value
    )
    experience_level: Mapped[str] = mapped_column(
        String(20), default=ExperienceLevel.beginner.value
    )
    preferred_horizon: Mapped[str] = mapped_column(
        String(20), default=InvestmentHorizon.medium.value
    )
    base_currency: Mapped[str] = mapped_column(String(3), default="USD")
