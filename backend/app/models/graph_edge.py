"""
GraphEdge model — stores semantic relationships between documents.
Written by OrganizerAgent, consumed by Phase 3 graph API.
"""

import uuid
from datetime import datetime

from sqlalchemy import Column, DateTime, Float, ForeignKey, String, func
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class GraphEdge(Base):
    __tablename__ = "graph_edges"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    source_id = Column(UUID(as_uuid=True), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    target_id = Column(UUID(as_uuid=True), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    edge_type = Column(String(128), nullable=False, default="semantic_similarity")
    weight = Column(Float, nullable=False, default=0.0)
    topic_label = Column(String(256), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
