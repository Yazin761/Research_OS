"""
Weekly digest email — run manually or via cron:

    cd backend && PYTHONPATH=. python -m app.tasks.digest
"""

from __future__ import annotations

import logging
import smtplib
from datetime import datetime, timedelta, timezone
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.models.document import Document, DocumentStatus
from app.models.graph_edge import GraphEdge
from app.models.query_log import QueryLog
from app.models.user import User

logging.basicConfig(level=logging.INFO, format="%(asctime)s [digest] %(message)s")
logger = logging.getLogger("research_os.digest")


def _build_digest_body(db: Session, user: User, since: datetime) -> str:
    new_docs = (
        db.query(Document)
        .filter(
            Document.user_id == user.id,
            Document.created_at >= since,
        )
        .order_by(Document.created_at.desc())
        .all()
    )
    query_count = (
        db.query(QueryLog)
        .filter(QueryLog.user_id == user.id, QueryLog.created_at >= since)
        .count()
    )

    doc_ids = [doc.id for doc in db.query(Document).filter(Document.user_id == user.id).all()]
    topics: list[str] = []
    if doc_ids:
        edges = (
            db.query(GraphEdge)
            .filter(GraphEdge.source_id.in_(doc_ids), GraphEdge.topic_label.isnot(None))
            .limit(20)
            .all()
        )
        topics = list({e.topic_label for e in edges if e.topic_label})[:5]

    lines = [
        f"Weekly Research OS digest for {user.email}",
        f"Period: {since.date()} — {datetime.now(timezone.utc).date()}",
        "",
        f"New documents: {len(new_docs)}",
        f"Chat queries: {query_count}",
    ]
    if new_docs:
        lines.append("")
        lines.append("Recently added:")
        for doc in new_docs[:10]:
            lines.append(f"  - {doc.title} ({doc.status}, {doc.chunk_count} chunks)")
    if topics:
        lines.append("")
        lines.append("Top topics in your knowledge graph:")
        for topic in topics:
            lines.append(f"  - {topic}")
    lines.append("")
    lines.append("Open your dashboard to explore: " + get_settings().app_public_url)
    return "\n".join(lines)


def send_digest_email(to_email: str, subject: str, body: str) -> None:
    settings = get_settings()
    if not settings.smtp_configured:
        raise RuntimeError("SMTP is not configured — set SMTP_HOST and SMTP_FROM in .env")

    msg = MIMEMultipart()
    msg["From"] = settings.smtp_from
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.attach(MIMEText(body, "plain"))

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
        server.starttls()
        if settings.smtp_user and settings.smtp_password:
            server.login(settings.smtp_user, settings.smtp_password)
        server.sendmail(settings.smtp_from, [to_email], msg.as_string())


def run_weekly_digest(days: int = 7) -> int:
    settings = get_settings()
    if not settings.digest_enabled:
        logger.warning("Digest disabled — set DIGEST_ENABLED=true to send emails")
        return 0

    if not settings.smtp_configured:
        logger.error("SMTP not configured — skipping digest")
        return 0

    since = datetime.now(timezone.utc) - timedelta(days=days)
    sent = 0
    db = SessionLocal()
    try:
        users = db.query(User).all()
        for user in users:
            body = _build_digest_body(db, user, since)
            try:
                send_digest_email(
                    user.email,
                    "Your weekly Research OS digest",
                    body,
                )
                sent += 1
                logger.info("Sent digest to %s", user.email)
            except Exception as exc:
                logger.error("Failed to send digest to %s: %s", user.email, exc)
    finally:
        db.close()
    return sent


if __name__ == "__main__":
    count = run_weekly_digest()
    print(f"Digest complete — sent {count} email(s)")
