"""
tasks/worker.py — Background worker process.

Run: python -m app.tasks.worker
"""

import base64
import logging
import signal
import time

from app.agents.graph import agent_graph
from app.core.redis import pop_job, publish_event_sync

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [worker] %(levelname)s %(message)s",
)
logger = logging.getLogger("research_os.worker")

_running = True


def _handle_shutdown(sig, frame):
    global _running
    logger.info("Shutdown signal received — finishing current job then stopping.")
    _running = False


signal.signal(signal.SIGINT, _handle_shutdown)
signal.signal(signal.SIGTERM, _handle_shutdown)


def process_job(job: dict) -> None:
    document_id: str = job["document_id"]
    user_id: str = job.get("user_id", "")
    source_type: str = job.get("source_type", "pdf")
    file_name: str = job.get("file_name", "unknown")
    source_url: str | None = job.get("source_url")

    logger.info(f"Processing job: document_id={document_id} type={source_type}")

    initial_state: dict = {
        "document_id": document_id,
        "user_id": user_id,
        "source_type": source_type,
        "file_name": file_name,
        "source_url": source_url,
        "chunk_count": 0,
        "ingest_success": False,
        "clusters_found": 0,
        "edges_written": 0,
        "proactive_summary": "",
        "monitor_events": [],
        "log": [],
    }

    if source_type == "pdf":
        file_bytes_b64 = job.get("file_bytes_b64")
        if not file_bytes_b64:
            publish_event_sync("Worker", "error", f"Missing PDF bytes for {document_id}")
            return
        initial_state["file_bytes"] = base64.b64decode(file_bytes_b64)

    try:
        final_state = agent_graph.invoke(initial_state)
        logger.info(f"Job done: {final_state.get('log', [])}")
    except Exception as exc:
        logger.error(f"Job failed with exception: {exc}", exc_info=True)
        publish_event_sync("Worker", "error", f"Unhandled error for {document_id}: {exc}")


def run_worker() -> None:
    logger.info("Research OS worker started — waiting for jobs...")
    publish_event_sync("Worker", "started", "Background worker is online and ready")

    while _running:
        try:
            job = pop_job(timeout=5)
            if job is None:
                continue
            process_job(job)
        except Exception as exc:
            logger.error(f"Worker loop error: {exc}", exc_info=True)
            time.sleep(1)

    logger.info("Worker stopped cleanly.")


if __name__ == "__main__":
    run_worker()
