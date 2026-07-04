"""Liveness and readiness probes."""

from __future__ import annotations

from fastapi import APIRouter
from sqlalchemy import text

from ...core.database import engine
from ...core.redis import ping_redis

router = APIRouter(tags=["health"])


@router.get("/health", summary="Liveness probe")
async def health() -> dict[str, str]:
    """Process is up. Cheap; used by load balancers and Docker healthchecks."""
    return {"status": "ok"}


@router.get("/health/ready", summary="Readiness probe")
async def ready() -> dict[str, object]:
    """Reports whether backing services (DB, Redis) are reachable."""
    db_ok = True
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
    except Exception:  # noqa: BLE001 — readiness must never raise
        db_ok = False

    redis_ok = await ping_redis()
    ready = db_ok and redis_ok
    return {
        "status": "ready" if ready else "degraded",
        "checks": {"database": db_ok, "redis": redis_ok},
    }
