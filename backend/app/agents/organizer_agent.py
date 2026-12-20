"""
OrganizerAgent — uses GPT-4o to cluster documents by topic and writes
semantic edges to the graph_edges table in Supabase.

Runs after IngestionAgent completes successfully.
"""

from __future__ import annotations

import asyncio
import json
import uuid

from openai import OpenAI

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.redis import publish_event_sync
from app.models.document import Document
from app.models.graph_edge import GraphEdge


def _get_all_document_summaries(db, user_id: uuid.UUID | None = None) -> list[dict]:
    """Return id + title + first 500 chars of first chunk content for one user."""
    from app.models.document import Chunk, DocumentStatus

    query = db.query(Document).filter(Document.status == DocumentStatus.READY.value)
    if user_id is not None:
        query = query.filter(Document.user_id == user_id)
    docs = query.all()
    summaries = []
    for doc in docs:
        first_chunk = (
            db.query(Chunk)
            .filter(Chunk.document_id == doc.id)
            .order_by(Chunk.chunk_index)
            .first()
        )
        excerpt = first_chunk.content[:500] if first_chunk else ""
        summaries.append(
            {"id": str(doc.id), "title": doc.title, "excerpt": excerpt}
        )
    return summaries


def run_organizer_agent(state: dict) -> dict:
    log: list[str] = list(state.get("log", []))

    if not state.get("ingest_success", False):
        return {"clusters_found": 0, "edges_written": 0, "log": log}

    publish_event_sync("OrganizerAgent", "started", "Analyzing document relationships")

    settings = get_settings()
    db = SessionLocal()
    clusters_found = 0
    edges_written = 0

    try:
        db_user_id: uuid.UUID | None = None
        try:
            doc = db.query(Document).filter(Document.id == uuid.UUID(state["document_id"])).first()
            if doc and doc.user_id:
                db_user_id = doc.user_id
        except Exception:
            pass

        summaries = _get_all_document_summaries(db, user_id=db_user_id)

        if len(summaries) < 2:
            publish_event_sync(
                "OrganizerAgent", "skipped", "Need at least 2 documents to find relationships"
            )
            log.append("OrganizerAgent: skipped (fewer than 2 documents)")
            return {"clusters_found": 0, "edges_written": 0, "log": log}

        # ── Ask GPT-4o to identify topic clusters & edges ─────────────────
        prompt = f"""You are a knowledge graph builder. Given these documents, identify semantic relationships.

Documents:
{json.dumps(summaries, indent=2)}

Return a JSON object with:
{{
  "clusters": [
    {{ "label": "topic name", "document_ids": ["uuid1", "uuid2"] }}
  ],
  "edges": [
    {{ "source_id": "uuid1", "target_id": "uuid2", "relationship": "related_topic", "weight": 0.85, "topic_label": "Machine Learning" }}
  ]
}}

Only include edges between documents with genuine semantic similarity (weight >= 0.6).
Return valid JSON only, no markdown."""

        client = OpenAI(api_key=settings.openai_api_key)
        response = client.chat.completions.create(
            model=settings.chat_model,
            messages=[
                {"role": "system", "content": "You are a knowledge graph builder. Return only valid JSON."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.1,
            response_format={"type": "json_object"},
        )

        raw = response.choices[0].message.content or "{}"
        data = json.loads(raw)

        clusters = data.get("clusters", [])
        edges = data.get("edges", [])
        clusters_found = len(clusters)

        publish_event_sync(
            "OrganizerAgent",
            "clusters_found",
            f"Identified {clusters_found} topic cluster(s): {', '.join(c['label'] for c in clusters)}",
        )

        # ── Write edges to Supabase ────────────────────────────────────────
        for edge in edges:
            try:
                src = uuid.UUID(edge["source_id"])
                tgt = uuid.UUID(edge["target_id"])
                if src == tgt:
                    continue
                # Upsert by deleting existing edge in same direction first
                existing = (
                    db.query(GraphEdge)
                    .filter(GraphEdge.source_id == src, GraphEdge.target_id == tgt)
                    .first()
                )
                if existing:
                    existing.weight = edge.get("weight", 0.7)
                    existing.topic_label = edge.get("topic_label")
                else:
                    db.add(
                        GraphEdge(
                            source_id=src,
                            target_id=tgt,
                            edge_type=edge.get("relationship", "semantic_similarity"),
                            weight=edge.get("weight", 0.7),
                            topic_label=edge.get("topic_label"),
                        )
                    )
                edges_written += 1
            except Exception as e:
                publish_event_sync("OrganizerAgent", "edge_error", str(e))

        db.commit()

        publish_event_sync(
            "OrganizerAgent",
            "completed",
            f"Wrote {edges_written} semantic edge(s) to knowledge graph",
        )
        log.append(f"OrganizerAgent: {clusters_found} clusters, {edges_written} edges")

        return {"clusters_found": clusters_found, "edges_written": edges_written, "log": log}

    except Exception as exc:
        publish_event_sync("OrganizerAgent", "error", str(exc))
        log.append(f"OrganizerAgent: error — {exc}")
        return {"clusters_found": 0, "edges_written": 0, "log": log}
    finally:
        db.close()
