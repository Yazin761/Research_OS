"""
Redis client — shared singleton for:
  • Job queue  : push_job / pop_job (LIST-based FIFO queue)
  • Pub/Sub    : publish_event / subscribe_events (CHANNEL-based broadcast)
"""

import json
from typing import AsyncGenerator

import redis.asyncio as aioredis
import redis as syncredis

from app.core.config import get_settings

# ── queue & pub/sub channel names ──────────────────────────────────────────
INGEST_QUEUE = "research_os:ingest_queue"
AGENT_CHANNEL = "research_os:agent_events"

# ── lazy singletons ─────────────────────────────────────────────────────────
_async_client: aioredis.Redis | None = None
_sync_client: syncredis.Redis | None = None


def get_async_redis() -> aioredis.Redis:
    global _async_client
    if _async_client is None:
        settings = get_settings()
        _async_client = aioredis.from_url(
            settings.redis_url,
            encoding="utf-8",
            decode_responses=True,
        )
    return _async_client


def get_sync_redis() -> syncredis.Redis:
    global _sync_client
    if _sync_client is None:
        settings = get_settings()
        _sync_client = syncredis.from_url(
            settings.redis_url,
            encoding="utf-8",
            decode_responses=True,
        )
    return _sync_client


# ── Job Queue helpers (sync — used by worker thread) ────────────────────────

def push_job(payload: dict) -> None:
    """Push a job dict to the ingest queue (right-push)."""
    r = get_sync_redis()
    r.rpush(INGEST_QUEUE, json.dumps(payload))


def pop_job(timeout: int = 5) -> dict | None:
    """Blocking left-pop with timeout. Returns None on timeout."""
    r = get_sync_redis()
    result = r.blpop(INGEST_QUEUE, timeout=timeout)
    if result is None:
        return None
    _, raw = result
    return json.loads(raw)


# ── Pub/Sub helpers ─────────────────────────────────────────────────────────

def publish_event_sync(agent: str, action: str, detail: str = "") -> None:
    """Publish an agent event from a sync context (worker thread)."""
    r = get_sync_redis()
    payload = json.dumps({"agent": agent, "action": action, "detail": detail})
    r.publish(AGENT_CHANNEL, payload)


async def publish_event(agent: str, action: str, detail: str = "") -> None:
    """Publish an agent event from an async context."""
    r = get_async_redis()
    payload = json.dumps({"agent": agent, "action": action, "detail": detail})
    await r.publish(AGENT_CHANNEL, payload)


async def subscribe_events() -> AsyncGenerator[dict, None]:
    """
    Async generator that yields agent event dicts from the pub/sub channel.
    Each caller gets its own pubsub handle so multiple WS clients work correctly.
    """
    r = get_async_redis()
    pubsub = r.pubsub()
    await pubsub.subscribe(AGENT_CHANNEL)
    try:
        async for message in pubsub.listen():
            if message["type"] == "message":
                yield json.loads(message["data"])
    finally:
        await pubsub.unsubscribe(AGENT_CHANNEL)
        await pubsub.aclose()
