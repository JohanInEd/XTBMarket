"""Redis client factory (cache, sessions, and — later — event streams).

Kept intentionally small for Phase 0: a lazily-created shared async client and a
ping helper for readiness checks. Event-stream helpers land alongside the
market-data ingestion work (PLAN.md §5).
"""

from __future__ import annotations

from redis.asyncio import Redis, from_url

from .config import settings

_client: Redis | None = None


def get_redis() -> Redis:
    global _client
    if _client is None:
        _client = from_url(settings.redis_url, encoding="utf-8", decode_responses=True)
    return _client


async def ping_redis() -> bool:
    try:
        return bool(await get_redis().ping())
    except Exception:  # noqa: BLE001 — readiness must never raise
        return False


async def close_redis() -> None:
    global _client
    if _client is not None:
        await _client.aclose()
        _client = None
