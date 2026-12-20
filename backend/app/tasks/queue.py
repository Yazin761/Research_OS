"""
tasks/queue.py — Job payload helpers for the Redis ingest queue.
"""

import base64

from app.core.redis import push_job


def enqueue_ingest_job(
    document_id: str,
    user_id: str,
    source_type: str = "pdf",
    file_name: str = "",
    file_bytes: bytes | None = None,
    source_url: str | None = None,
) -> None:
    payload: dict = {
        "document_id": document_id,
        "user_id": user_id,
        "source_type": source_type,
        "file_name": file_name,
    }
    if file_bytes is not None:
        payload["file_bytes_b64"] = base64.b64encode(file_bytes).decode("utf-8")
    if source_url:
        payload["source_url"] = source_url
    push_job(payload)
