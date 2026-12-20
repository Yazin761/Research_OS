import uuid
from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.document import Chunk, Document
from app.rag import chroma_store, embedder


@dataclass
class RetrievedChunk:
    chunk_id: uuid.UUID
    document_id: uuid.UUID
    title: str
    excerpt: str
    chunk_index: int
    distance: float


async def retrieve_relevant_chunks(
    db: Session,
    query: str,
    user_id: uuid.UUID,
    document_ids: list[uuid.UUID] | None = None,
    top_k: int | None = None,
) -> list[RetrievedChunk]:
    settings = get_settings()
    k = top_k or settings.retrieval_top_k
    query_embedding = await embedder.embed_query(query)

    user_doc_query = db.query(Document.id).filter(Document.user_id == user_id)
    if document_ids:
        user_doc_query = user_doc_query.filter(Document.id.in_(document_ids))
    allowed_doc_ids = [str(row[0]) for row in user_doc_query.all()]
    if not allowed_doc_ids:
        return []

    results = chroma_store.query_similar(
        query_embedding=query_embedding,
        top_k=k,
        document_ids=allowed_doc_ids,
        user_id=str(user_id),
    )

    ids = results.get("ids", [[]])[0]
    distances = results.get("distances", [[]])[0]
    if not ids:
        return []

    chunks = db.query(Chunk).filter(Chunk.chroma_id.in_(ids)).all()
    chunk_by_chroma = {chunk.chroma_id: chunk for chunk in chunks}
    document_ids_found = {chunk.document_id for chunk in chunks}
    documents = (
        db.query(Document)
        .filter(Document.id.in_(document_ids_found), Document.user_id == user_id)
        .all()
    )
    title_by_doc = {doc.id: doc.title for doc in documents}

    retrieved: list[RetrievedChunk] = []
    for chroma_id, distance in zip(ids, distances):
        chunk = chunk_by_chroma.get(chroma_id)
        if not chunk:
            continue
        if chunk.document_id not in title_by_doc:
            continue
        retrieved.append(
            RetrievedChunk(
                chunk_id=chunk.id,
                document_id=chunk.document_id,
                title=title_by_doc.get(chunk.document_id, "Unknown"),
                excerpt=chunk.content,
                chunk_index=chunk.chunk_index,
                distance=float(distance),
            )
        )
    return retrieved
