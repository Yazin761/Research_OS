"""Pre-flight checks for live test."""
import asyncio
import sys

import httpx
from sqlalchemy import text

from app.core.database import engine
from app.core.openai_client import get_openai_client
from app.rag import chroma_store


def check_database() -> bool:
    print("=== Database ===")
    try:
        with engine.connect() as conn:
            value = conn.execute(text("SELECT 1")).scalar()
            tables = conn.execute(
                text("SELECT tablename FROM pg_tables WHERE schemaname = 'public'")
            ).fetchall()
            print(f"  Connection: OK (SELECT 1 -> {value})")
            print(f"  Tables: {[row[0] for row in tables]}")
            required = {"users", "documents", "chunks", "graph_edges", "query_logs", "graph_shares"}
            missing = required - {row[0] for row in tables}
            if missing:
                print(f"  WARNING: missing tables {missing} — run postgres/init.sql in Supabase")
                return False
            return True
    except Exception as exc:
        print(f"  FAILED: {exc}")
        return False


def check_chroma() -> bool:
    print("=== ChromaDB ===")
    try:
        with httpx.Client(base_url="http://localhost:8001", timeout=10.0) as client:
            response = client.get("/api/v2/heartbeat")
            response.raise_for_status()
            print(f"  Heartbeat: OK ({response.json()})")
        collection_id = chroma_store._get_or_create_collection_id()
        print(f"  Collection: OK (id={collection_id})")
        return True
    except Exception as exc:
        print(f"  FAILED: {exc}")
        return False


async def check_openai() -> bool:
    print("=== OpenAI ===")
    try:
        client = get_openai_client()
        response = await client.embeddings.create(
            model="text-embedding-3-small",
            input=["connectivity test"],
        )
        dims = len(response.data[0].embedding)
        print(f"  Embeddings: OK (dims={dims})")
        return True
    except Exception as exc:
        print(f"  FAILED: {exc}")
        return False


async def main() -> int:
    results = [
        check_database(),
        check_chroma(),
        await check_openai(),
    ]
    print()
    if all(results):
        print("ALL CHECKS PASSED — ready for live upload/chat test")
        return 0
    print("SOME CHECKS FAILED — fix issues above before live test")
    return 1


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
