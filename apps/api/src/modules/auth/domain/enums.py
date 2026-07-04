"""Auth/identity domain enums."""

from __future__ import annotations

from enum import StrEnum


class RoleName(StrEnum):
    """RBAC roles (PLAN.md §10). Ordered loosely by privilege."""

    user = "user"
    premium = "premium"
    admin = "admin"
    system = "system"
