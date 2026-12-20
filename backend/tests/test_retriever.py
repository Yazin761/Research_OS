import uuid
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.models.document import Chunk, Document
from app.rag.retriever import retrieve_relevant_chunks


@pytest.mark.asyncio
async def test_retriever_preserves_chroma_ranking():
    doc_id = uuid.uuid4()
    chunk_b = Chunk(
        id=uuid.uuid4(),
        document_id=doc_id,
        chunk_index=1,
        content="beta content",
        chroma_id="b",
        token_count=2,
    )
    chunk_a = Chunk(
        id=uuid.uuid4(),
        document_id=doc_id,
        chunk_index=0,
        content="alpha content",
        chroma_id="a",
        token_count=2,
    )
    user_id = uuid.uuid4()
    document = Document(
        id=doc_id,
        title="Test Doc",
        source_type="pdf",
        file_name="test.pdf",
        status="ready",
        chunk_count=2,
        user_id=user_id,
    )

    db = MagicMock()
    chunk_query = MagicMock()
    chunk_query.filter.return_value.all.return_value = [chunk_b, chunk_a]
    doc_query = MagicMock()
    doc_query.filter.return_value = doc_query
    doc_query.all.side_effect = [[(doc_id,)], [document]]

    def query_side_effect(model):
        if model is Chunk:
            return chunk_query
        return doc_query

    db.query.side_effect = query_side_effect

    chroma_result = {
        "ids": [["b", "a"]],
        "distances": [[0.1, 0.4]],
    }

    with patch("app.rag.retriever.embedder.embed_query", new=AsyncMock(return_value=[0.1, 0.2])):
        with patch("app.rag.retriever.chroma_store.query_similar", return_value=chroma_result):
            results = await retrieve_relevant_chunks(
                db=db, query="beta", user_id=user_id, top_k=2
            )

    assert len(results) == 2
    assert results[0].excerpt == "beta content"
    assert results[1].excerpt == "alpha content"
    assert results[0].distance < results[1].distance
