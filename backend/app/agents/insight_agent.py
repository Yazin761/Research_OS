"""
InsightAgent — proactively generates a cluster summary when the Organizer
Agent detected new topic clusters. Publishes the summary as a Redis event
so the frontend can surface it as a "proactive insight" card.
"""

from __future__ import annotations

import json

from openai import OpenAI

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.redis import publish_event_sync
from app.models.document import Chunk, Document, DocumentStatus


def run_insight_agent(state: dict) -> dict:
    log: list[str] = list(state.get("log", []))
    clusters_found: int = state.get("clusters_found", 0)

    # Only fire proactive summary when the organizer found clusters
    if clusters_found == 0:
        log.append("InsightAgent: no clusters to summarize, skipping")
        return {"proactive_summary": "", "log": log}

    publish_event_sync(
        "InsightAgent",
        "started",
        f"Generating proactive summary for {clusters_found} cluster(s)",
    )

    settings = get_settings()
    db = SessionLocal()

    try:
        # Gather excerpts from all ready documents for the summary
        docs = (
            db.query(Document)
            .filter(Document.status == DocumentStatus.READY.value)
            .all()
        )
        excerpts = []
        for doc in docs[:6]:  # cap at 6 docs to stay within token budget
            first_chunk = (
                db.query(Chunk)
                .filter(Chunk.document_id == doc.id)
                .order_by(Chunk.chunk_index)
                .first()
            )
            if first_chunk:
                excerpts.append(f"[{doc.title}]: {first_chunk.content[:400]}")

        if not excerpts:
            return {"proactive_summary": "", "log": log}

        prompt = f"""You are a research assistant. Based on these document excerpts, write a concise 2-3 sentence synthesis highlighting the most important cross-document insight or connection.

Excerpts:
{chr(10).join(excerpts)}

Write a proactive insight summary:"""

        client = OpenAI(api_key=settings.openai_api_key)
        response = client.chat.completions.create(
            model=settings.chat_model,
            messages=[
                {"role": "system", "content": "You identify connections across research documents."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.3,
            max_tokens=200,
        )

        summary = response.choices[0].message.content or ""
        publish_event_sync(
            "InsightAgent",
            "proactive_insight",
            summary,
        )
        log.append(f"InsightAgent: generated proactive summary ({len(summary)} chars)")

        return {"proactive_summary": summary, "log": log}

    except Exception as exc:
        publish_event_sync("InsightAgent", "error", str(exc))
        log.append(f"InsightAgent: error — {exc}")
        return {"proactive_summary": "", "log": log}
    finally:
        db.close()
