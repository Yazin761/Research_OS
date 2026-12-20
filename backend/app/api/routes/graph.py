import secrets
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.schemas import GraphLink, GraphNode, GraphResponse, GraphShareResponse
from app.core.config import get_settings
from app.core.database import get_db
from app.models.document import Document, DocumentStatus
from app.models.graph_edge import GraphEdge
from app.models.graph_share import GraphShare
from app.models.user import User

router = APIRouter(prefix="/api/graph", tags=["graph"])


def _build_graph_for_documents(documents: list[Document], db: Session) -> GraphResponse:
    doc_map = {doc.id: doc for doc in documents}
    nodes: list[GraphNode] = []
    edges: list[GraphLink] = []

    for doc in documents:
        nodes.append(
            GraphNode(
                id=str(doc.id),
                title=doc.title,
                type="document",
                status=doc.status,
                chunk_count=doc.chunk_count,
            )
        )

    if not doc_map:
        return GraphResponse(nodes=[], edges=[])

    db_edges = (
        db.query(GraphEdge)
        .filter(
            GraphEdge.source_id.in_(doc_map.keys()),
            GraphEdge.target_id.in_(doc_map.keys()),
        )
        .all()
    )

    unique_topics: set[str] = set()
    written_topic_links: set[tuple[str, str]] = set()

    for edge in db_edges:
        if edge.source_id not in doc_map or edge.target_id not in doc_map:
            continue

        src_str = str(edge.source_id)
        tgt_str = str(edge.target_id)

        edges.append(
            GraphLink(
                source=src_str,
                target=tgt_str,
                type="semantic",
                weight=edge.weight,
            )
        )

        topic = edge.topic_label
        if topic and topic.strip():
            topic_str = topic.strip()
            topic_node_id = f"topic:{topic_str}"
            unique_topics.add(topic_str)

            for doc_str in (src_str, tgt_str):
                link = (doc_str, topic_node_id)
                if link not in written_topic_links:
                    written_topic_links.add(link)
                    edges.append(
                        GraphLink(
                            source=doc_str,
                            target=topic_node_id,
                            type="topic",
                            weight=1.0,
                        )
                    )

    for topic in unique_topics:
        nodes.append(
            GraphNode(
                id=f"topic:{topic}",
                title=topic,
                type="topic",
            )
        )

    return GraphResponse(nodes=nodes, edges=edges)


@router.get("", response_model=GraphResponse)
def get_graph_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    documents = (
        db.query(Document)
        .filter(
            Document.user_id == current_user.id,
            Document.status == DocumentStatus.READY.value,
        )
        .all()
    )
    return _build_graph_for_documents(documents, db)


@router.post("/share", response_model=GraphShareResponse)
def create_graph_share(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    settings = get_settings()
    token = secrets.token_urlsafe(32)
    expires_at = datetime.now(timezone.utc) + timedelta(days=30)

    share = GraphShare(user_id=current_user.id, token=token, expires_at=expires_at)
    db.add(share)
    db.commit()

    public_url = f"{settings.app_public_url.rstrip('/')}/graph/public/{token}"
    return GraphShareResponse(token=token, public_url=public_url, expires_at=expires_at)


@router.get("/public/{token}", response_model=GraphResponse)
def get_public_graph(token: str, db: Session = Depends(get_db)):
    share = db.query(GraphShare).filter(GraphShare.token == token).first()
    if not share:
        raise HTTPException(status_code=404, detail="Share link not found")

    if share.expires_at and share.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=410, detail="Share link has expired")

    documents = (
        db.query(Document)
        .filter(
            Document.user_id == share.user_id,
            Document.status == DocumentStatus.READY.value,
        )
        .all()
    )
    return _build_graph_for_documents(documents, db)
