from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.schemas import AnalyticsResponse
from app.core.database import get_db
from app.models.document import Document, DocumentStatus
from app.models.graph_edge import GraphEdge
from app.models.query_log import QueryLog
from app.models.user import User

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("", response_model=AnalyticsResponse)
def get_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_docs = db.query(Document).filter(Document.user_id == current_user.id)
    document_count = user_docs.count()
    ready_document_count = user_docs.filter(Document.status == DocumentStatus.READY.value).count()
    query_count = db.query(QueryLog).filter(QueryLog.user_id == current_user.id).count()

    doc_ids = [row[0] for row in user_docs.with_entities(Document.id).all()]
    top_topics: list[str] = []
    if doc_ids:
        topic_rows = (
            db.query(GraphEdge.topic_label, func.count(GraphEdge.id).label("cnt"))
            .filter(
                GraphEdge.topic_label.isnot(None),
                GraphEdge.source_id.in_(doc_ids),
            )
            .group_by(GraphEdge.topic_label)
            .order_by(func.count(GraphEdge.id).desc())
            .limit(5)
            .all()
        )
        top_topics = [row[0] for row in topic_rows if row[0]]

    return AnalyticsResponse(
        document_count=document_count,
        ready_document_count=ready_document_count,
        query_count=query_count,
        top_topics=top_topics,
    )
