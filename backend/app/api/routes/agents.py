"""
agents.py — Phase 2 agent API routes

  GET  /api/agents/status   — current agent states + queue depth (REST)
  WS   /api/agents/feed     — live agent event stream (WebSocket)
"""

import asyncio
import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.core.redis import INGEST_QUEUE, get_async_redis, get_sync_redis, subscribe_events

router = APIRouter(prefix="/api/agents", tags=["agents"])


@router.get("/status")
async def agent_status():
    """
    Returns current queue depth and a simple agent health snapshot.
    """
    r = get_sync_redis()
    queue_depth = r.llen(INGEST_QUEUE)

    return {
        "queue_depth": queue_depth,
        "agents": [
            {"name": "IngestionAgent", "status": "idle" if queue_depth == 0 else "busy"},
            {"name": "OrganizerAgent", "status": "idle"},
            {"name": "InsightAgent",   "status": "idle"},
            {"name": "MonitorAgent",   "status": "idle"},
        ],
    }


@router.websocket("/feed")
async def agent_feed(websocket: WebSocket):
    """
    WebSocket endpoint — streams live agent events from Redis pub/sub.
    Each event:
      { "agent": "IngestionAgent", "action": "chunked", "detail": "Created 42 chunks" }
    """
    await websocket.accept()
    try:
        async for event in subscribe_events():
            await websocket.send_text(json.dumps(event))
    except WebSocketDisconnect:
        pass
    except Exception as exc:
        try:
            await websocket.send_text(json.dumps({"agent": "system", "action": "error", "detail": str(exc)}))
        except Exception:
            pass
    finally:
        try:
            await websocket.close()
        except Exception:
            pass
