import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.schemas import ChatRequest, ChatResponse, SourceCitation
from app.core.config import get_settings
from app.core.database import get_db
from app.core.openai_client import get_openai_client
from app.models.document import Document
from app.models.query_log import QueryLog
from app.models.user import User
from app.rag.retriever import retrieve_relevant_chunks

router = APIRouter(prefix="/api/chat", tags=["chat"])

SYSTEM_PROMPT = """You are a research assistant. Answer using only the provided sources.
Cite sources inline using [1], [2], etc. matching the source numbers given.
If the sources do not contain enough information, say so clearly."""


@router.post("", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    settings = get_settings()
    doc_filter = request.document_ids or None

    if doc_filter:
        allowed = {
            row[0]
            for row in db.query(Document.id)
            .filter(Document.user_id == current_user.id, Document.id.in_(doc_filter))
            .all()
        }
        doc_filter = [doc_id for doc_id in doc_filter if doc_id in allowed]
        if not doc_filter:
            raise HTTPException(status_code=404, detail="No accessible documents in filter")

    retrieved = await retrieve_relevant_chunks(
        db=db,
        query=request.message,
        document_ids=doc_filter,
        user_id=current_user.id,
        top_k=settings.retrieval_top_k,
    )

    if not retrieved:
        raise HTTPException(
            status_code=404,
            detail="No relevant content found. Upload documents first.",
        )

    source_blocks = []
    for index, chunk in enumerate(retrieved, start=1):
        source_blocks.append(
            f"[{index}] Title: {chunk.title}\nExcerpt: {chunk.excerpt}"
        )

    user_prompt = (
        "Sources:\n"
        + "\n\n".join(source_blocks)
        + f"\n\nQuestion: {request.message}"
    )

    client = get_openai_client()
    completion = await client.chat.completions.create(
        model=settings.chat_model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.2,
    )

    answer = completion.choices[0].message.content or ""
    sources = [
        SourceCitation(
            index=index,
            document_id=chunk.document_id,
            title=chunk.title,
            excerpt=chunk.excerpt[:500],
            chunk_id=chunk.chunk_id,
        )
        for index, chunk in enumerate(retrieved, start=1)
    ]

    db.add(QueryLog(user_id=current_user.id, message=request.message))
    db.commit()

    return ChatResponse(answer=answer, sources=sources)
