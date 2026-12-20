"""
MonitorAgent — the final node in every LangGraph run.
  1. Logs the completed pipeline run to Redis.
  2. Publishes a final "pipeline_complete" event so the frontend feed closes the run.
  3. Checks if there are pending jobs in the queue and publishes a readiness event.
"""

from __future__ import annotations

from app.core.redis import INGEST_QUEUE, get_sync_redis, publish_event_sync


def run_monitor_agent(state: dict) -> dict:
    log: list[str] = list(state.get("log", []))
    document_id: str = state.get("document_id", "unknown")
    ingest_success: bool = state.get("ingest_success", False)
    chunk_count: int = state.get("chunk_count", 0)
    clusters_found: int = state.get("clusters_found", 0)
    edges_written: int = state.get("edges_written", 0)

    # ── Check queue depth ──────────────────────────────────────────────────
    r = get_sync_redis()
    queue_depth = r.llen(INGEST_QUEUE)

    status = "success" if ingest_success else "failed"
    summary = (
        f"Pipeline {status} for doc {document_id[:8]}… | "
        f"chunks={chunk_count} clusters={clusters_found} edges={edges_written} | "
        f"queue_remaining={queue_depth}"
    )

    publish_event_sync("MonitorAgent", "pipeline_complete", summary)
    log.append(f"MonitorAgent: {summary}")

    if queue_depth > 0:
        publish_event_sync(
            "MonitorAgent",
            "queue_watch",
            f"{queue_depth} document(s) still pending in queue",
        )

    events = [summary]
    return {"monitor_events": events, "log": log}
