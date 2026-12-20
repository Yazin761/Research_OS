"""
IngestionAgent — chunks PDF or URL content, generates embeddings, persists to
ChromaDB + Supabase, then publishes real-time events to Redis.
"""

from __future__ import annotations

import asyncio
import uuid

from app.core.database import SessionLocal
from app.core.redis import publish_event_sync
from app.models.document import Chunk, Document, DocumentStatus
from app.rag import chroma_store, embedder
from app.rag.chunker import chunk_pdf, chunk_url


def run_ingestion_agent(state: dict) -> dict:
    document_id: str = state["document_id"]
    user_id: str = state.get("user_id", "")
    source_type: str = state.get("source_type", "pdf")
    log: list[str] = list(state.get("log", []))

    publish_event_sync(
        agent="IngestionAgent",
        action="started",
        detail=f"Processing document {document_id}",
    )

    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == uuid.UUID(document_id)).first()
        if doc is None:
            publish_event_sync("IngestionAgent", "error", f"Document {document_id} not found in DB")
            return {"ingest_success": False, "chunk_count": 0, "log": log + ["IngestionAgent: document not found"]}

        publish_event_sync("IngestionAgent", "chunking", f"Extracting content from {source_type}")
        if source_type == "url":
            source_url = state.get("source_url") or doc.source_url
            if not source_url:
                raise ValueError("Missing source URL for URL ingestion")
            title, text_chunks = chunk_url(source_url)
            if title and doc.title in ("Web Article", source_url):
                doc.title = title[:512]
        else:
            file_bytes: bytes = state["file_bytes"]
            text_chunks = chunk_pdf(file_bytes)

        publish_event_sync("IngestionAgent", "chunked", f"Created {len(text_chunks)} chunks")
        log.append(f"IngestionAgent: created {len(text_chunks)} chunks")

        publish_event_sync("IngestionAgent", "embedding", "Generating OpenAI embeddings")
        texts = [c.content for c in text_chunks]
        embeddings = asyncio.run(embedder.embed_texts(texts))
        publish_event_sync("IngestionAgent", "embedded", f"Embedded {len(embeddings)} chunks")

        chroma_ids: list[str] = []
        metadatas: list[dict] = []
        chunk_rows: list[Chunk] = []

        for text_chunk, embedding in zip(text_chunks, embeddings):
            chroma_id = f"{document_id}:{text_chunk.index}"
            chroma_ids.append(chroma_id)
            metadata = {
                "document_id": document_id,
                "chunk_index": text_chunk.index,
            }
            if user_id:
                metadata["user_id"] = user_id
            metadatas.append(metadata)
            chunk_rows.append(
                Chunk(
                    document_id=uuid.UUID(document_id),
                    chunk_index=text_chunk.index,
                    content=text_chunk.content,
                    chroma_id=chroma_id,
                    token_count=text_chunk.token_count,
                )
            )

        chroma_store.upsert_chunks(
            chroma_ids=chroma_ids,
            embeddings=embeddings,
            documents=texts,
            metadatas=metadatas,
        )
        db.add_all(chunk_rows)

        doc.status = DocumentStatus.READY.value
        doc.chunk_count = len(chunk_rows)
        db.commit()

        publish_event_sync(
            "IngestionAgent",
            "completed",
            f"Document '{doc.title}' is ready — {len(chunk_rows)} chunks stored",
        )
        log.append(f"IngestionAgent: completed, {len(chunk_rows)} chunks ready")

        return {
            "ingest_success": True,
            "chunk_count": len(chunk_rows),
            "log": log,
        }

    except Exception as exc:
        publish_event_sync("IngestionAgent", "error", str(exc))
        log.append(f"IngestionAgent: error — {exc}")
        doc = db.query(Document).filter(Document.id == uuid.UUID(document_id)).first()
        if doc:
            doc.status = DocumentStatus.FAILED.value
            db.commit()
        return {"ingest_success": False, "chunk_count": 0, "log": log}
    finally:
        db.close()
