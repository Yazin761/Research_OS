import uuid
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.schemas import DocumentResponse, UploadResponse, UrlIngestRequest
from app.core.database import get_db
from app.models.document import Document, DocumentStatus
from app.models.user import User
from app.tasks.queue import enqueue_ingest_job

router = APIRouter(prefix="/api/documents", tags=["documents"])


def _title_from_filename(filename: str) -> str:
    name = filename.rsplit(".", 1)[0]
    return name.replace("_", " ").replace("-", " ").strip() or "Untitled Document"


def _title_from_url(url: str) -> str:
    path = urlparse(url).path.rstrip("/")
    if path:
        segment = path.split("/")[-1]
        if segment:
            return segment.replace("-", " ").replace("_", " ").strip()[:512]
    return urlparse(url).netloc or "Web Article"


@router.post("/upload", response_model=UploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    document = Document(
        title=_title_from_filename(file.filename),
        source_type="pdf",
        file_name=file.filename,
        status=DocumentStatus.PROCESSING.value,
        user_id=current_user.id,
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    enqueue_ingest_job(
        document_id=str(document.id),
        user_id=str(current_user.id),
        source_type="pdf",
        file_name=file.filename,
        file_bytes=file_bytes,
    )

    return UploadResponse(
        id=document.id,
        title=document.title,
        chunk_count=0,
        status=document.status,
    )


@router.post("/ingest-url", response_model=UploadResponse)
async def ingest_url(
    body: UrlIngestRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    url = body.url.strip()
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise HTTPException(status_code=400, detail="URL must use http or https")

    document = Document(
        title=_title_from_url(url),
        source_type="url",
        file_name=url[:512],
        source_url=url,
        status=DocumentStatus.PROCESSING.value,
        user_id=current_user.id,
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    enqueue_ingest_job(
        document_id=str(document.id),
        user_id=str(current_user.id),
        source_type="url",
        file_name=url,
        source_url=url,
    )

    return UploadResponse(
        id=document.id,
        title=document.title,
        chunk_count=0,
        status=document.status,
    )


@router.get("", response_model=list[DocumentResponse])
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    documents = (
        db.query(Document)
        .filter(Document.user_id == current_user.id)
        .order_by(Document.created_at.desc())
        .all()
    )
    return documents
