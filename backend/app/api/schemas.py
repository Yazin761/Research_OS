import uuid
from datetime import datetime

from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from app.models.document import Document, DocumentStatus


class DocumentResponse(BaseModel):
    id: uuid.UUID
    title: str
    source_type: str
    file_name: str
    status: str
    chunk_count: int
    created_at: datetime

    model_config = {"from_attributes": True}


class UploadResponse(BaseModel):
    id: uuid.UUID
    title: str
    chunk_count: int
    status: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    document_ids: list[uuid.UUID] = Field(default_factory=list)


class SourceCitation(BaseModel):
    index: int
    document_id: uuid.UUID
    title: str
    excerpt: str
    chunk_id: uuid.UUID


class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceCitation]


class GraphNode(BaseModel):
    id: str
    title: str
    type: str  # "document" or "topic"
    status: str | None = None
    chunk_count: int | None = None


class GraphLink(BaseModel):
    source: str
    target: str
    type: str  # "semantic" or "topic"
    weight: float


class GraphResponse(BaseModel):
    nodes: list[GraphNode]
    edges: list[GraphLink]


class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: uuid.UUID
    email: str
    created_at: datetime

    model_config = {"from_attributes": True}


class UrlIngestRequest(BaseModel):
    url: str = Field(..., min_length=8, max_length=2048)


class AnalyticsResponse(BaseModel):
    document_count: int
    ready_document_count: int
    query_count: int
    top_topics: list[str]


class GraphShareResponse(BaseModel):
    token: str
    public_url: str
    expires_at: datetime | None = None

