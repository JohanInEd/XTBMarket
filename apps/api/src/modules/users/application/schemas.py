"""DTOs for user profile read/update."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field

from ..domain.enums import ExperienceLevel, InvestmentHorizon, RiskProfile


class ProfileRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: str
    risk_profile: RiskProfile
    experience_level: ExperienceLevel
    preferred_horizon: InvestmentHorizon
    base_currency: str


class ProfileUpdate(BaseModel):
    risk_profile: RiskProfile | None = None
    experience_level: ExperienceLevel | None = None
    preferred_horizon: InvestmentHorizon | None = None
    base_currency: str | None = Field(default=None, min_length=3, max_length=3)
