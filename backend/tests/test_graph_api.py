import uuid
from fastapi.testclient import TestClient
from unittest.mock import MagicMock

from app.api.deps import get_current_user
from app.main import app
from app.core.database import get_db
from app.models.document import Document
from app.models.graph_edge import GraphEdge
from app.models.user import User

client = TestClient(app)


def test_graph_api_endpoint_structure():
    # ── Arrange: Create Mock Database records ──────────────────────────────
    doc_1_id = uuid.uuid4()
    doc_2_id = uuid.uuid4()

    user_id = uuid.uuid4()
    mock_user = User(id=user_id, email="test@example.com", hashed_password="hashed")

    mock_doc_1 = Document(
        id=doc_1_id,
        title="Attention Is All You Need",
        source_type="pdf",
        file_name="attention.pdf",
        status="ready",
        chunk_count=18,
        user_id=user_id,
    )
    mock_doc_2 = Document(
        id=doc_2_id,
        title="Generative Adversarial Nets",
        source_type="pdf",
        file_name="gan.pdf",
        status="ready",
        chunk_count=24,
        user_id=user_id,
    )

    mock_edge = GraphEdge(
        id=uuid.uuid4(),
        source_id=doc_1_id,
        target_id=doc_2_id,
        edge_type="related_topic",
        weight=0.85,
        topic_label="Deep Learning",
    )

    # Mock DB queries
    mock_db = MagicMock()
    
    # Simple query router mock helper
    def mock_query(model):
        query_mock = MagicMock()
        if model is Document:
            query_mock.filter.return_value.all.return_value = [mock_doc_1, mock_doc_2]
        elif model is GraphEdge:
            query_mock.filter.return_value.all.return_value = [mock_edge]
        else:
            query_mock.all.return_value = []
        return query_mock

    mock_db.query.side_effect = mock_query

    # ── Act: Override FastAPI get_db dependency and request ────────────────
    app.dependency_overrides[get_db] = lambda: mock_db
    app.dependency_overrides[get_current_user] = lambda: mock_user

    try:
        response = client.get("/api/graph")
        assert response.status_code == 200
        data = response.json()

        # ── Assert nodes structure ─────────────────────────────────────────
        nodes = data["nodes"]
        # Should have 3 nodes: doc_1, doc_2, and the virtual topic node
        assert len(nodes) == 3

        doc_nodes = [n for n in nodes if n["type"] == "document"]
        topic_nodes = [n for n in nodes if n["type"] == "topic"]

        assert len(doc_nodes) == 2
        assert len(topic_nodes) == 1
        assert topic_nodes[0]["title"] == "Deep Learning"
        assert topic_nodes[0]["id"] == "topic:Deep Learning"

        # ── Assert edges structure ─────────────────────────────────────────
        edges = data["edges"]
        # Should have 3 edges:
        # 1. Semantic edge between doc_1 and doc_2
        # 2. Topic edge between doc_1 and Topic Node
        # 3. Topic edge between doc_2 and Topic Node
        assert len(edges) == 3

        semantic_edges = [e for e in edges if e["type"] == "semantic"]
        topic_edges = [e for e in edges if e["type"] == "topic"]

        assert len(semantic_edges) == 1
        assert semantic_edges[0]["source"] == str(doc_1_id)
        assert semantic_edges[0]["target"] == str(doc_2_id)
        assert semantic_edges[0]["weight"] == 0.85

        assert len(topic_edges) == 2
        topic_sources = {e["source"] for e in topic_edges}
        assert str(doc_1_id) in topic_sources
        assert str(doc_2_id) in topic_sources
        assert all(e["target"] == "topic:Deep Learning" for e in topic_edges)

    finally:
        # Clean up dependency override
        app.dependency_overrides.pop(get_db, None)
        app.dependency_overrides.pop(get_current_user, None)
