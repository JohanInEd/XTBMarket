"""User-profile domain enums.

The context lists six "profiles" (Conservador, Moderado, Agresivo, Principiante,
Experimentado, Profesional). We model them as two orthogonal dimensions —
*risk appetite* and *experience* — which is how the recommendation engine will
shift signal thresholds and stop distances (PLAN.md §8.5).
"""

from __future__ import annotations

from enum import StrEnum


class RiskProfile(StrEnum):
    conservative = "conservative"
    moderate = "moderate"
    aggressive = "aggressive"


class ExperienceLevel(StrEnum):
    beginner = "beginner"
    experienced = "experienced"
    professional = "professional"


class InvestmentHorizon(StrEnum):
    short = "short"
    medium = "medium"
    long = "long"
