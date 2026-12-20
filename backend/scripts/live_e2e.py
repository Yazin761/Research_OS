"""
Live E2E smoke test (Phase 4): register/login -> upload -> list -> chat -> analytics.

Requires: backend on :8000, worker running, Chroma + Redis up, DB migrated.

  cd backend
  $env:PYTHONPATH="."
  python scripts/live_e2e.py
"""
import asyncio
import os
import sys
import time
from pathlib import Path

import httpx

API = os.environ.get("API_URL", "http://localhost:8000")
FIXTURE = Path(__file__).parent / "sample.pdf"
TEST_EMAIL = os.environ.get("E2E_EMAIL", "e2e@research-os.test")
TEST_PASSWORD = os.environ.get("E2E_PASSWORD", "e2epass12345")


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


async def register_or_login(client: httpx.AsyncClient) -> str:
    reg = await client.post(
        "/api/auth/register",
        json={"email": TEST_EMAIL, "password": TEST_PASSWORD},
    )
    if reg.status_code == 201:
        print("Register: OK")
    elif reg.status_code == 400:
        print("Register: user exists, logging in")
    else:
        print("Register:", reg.status_code, reg.text)
        reg.raise_for_status()

    login = await client.post(
        "/api/auth/login",
        data={"username": TEST_EMAIL, "password": TEST_PASSWORD},
    )
    login.raise_for_status()
    token = login.json()["access_token"]
    print("Login: OK")
    return token


async def wait_for_ready(
    client: httpx.AsyncClient,
    headers: dict[str, str],
    doc_id: str,
    timeout_sec: int = 120,
) -> bool:
    deadline = time.time() + timeout_sec
    while time.time() < deadline:
        listing = await client.get("/api/documents", headers=headers)
        listing.raise_for_status()
        for doc in listing.json():
            if doc["id"] == doc_id:
                if doc["status"] == "ready":
                    return True
                if doc["status"] == "failed":
                    print("Document ingestion failed")
                    return False
        await asyncio.sleep(2)
    print("Timed out waiting for document to become ready (is the worker running?)")
    return False


async def main() -> int:
    if not FIXTURE.exists():
        print(f"Missing fixture: {FIXTURE}")
        print("Add a small PDF at backend/scripts/sample.pdf or set another path.")
        return 1

    async with httpx.AsyncClient(base_url=API, timeout=120.0) as client:
        health = await client.get("/health")
        print("Health:", health.status_code, health.json())
        if health.status_code != 200:
            return 1

        token = await register_or_login(client)
        headers = auth_headers(token)

        me = await client.get("/api/auth/me", headers=headers)
        print("Me:", me.json()["email"])

        with FIXTURE.open("rb") as f:
            upload = await client.post(
                "/api/documents/upload",
                headers=headers,
                files={"file": ("research-notes.pdf", f, "application/pdf")},
            )
        print("Upload:", upload.status_code)
        if upload.status_code != 200:
            print(upload.text)
            return 1
        doc = upload.json()
        doc_id = doc["id"]
        print("  doc:", doc)

        if not await wait_for_ready(client, headers, doc_id):
            return 1
        print("Ingestion: ready")

        listing = await client.get("/api/documents", headers=headers)
        print("List:", listing.status_code, f"{len(listing.json())} document(s)")

        analytics = await client.get("/api/analytics", headers=headers)
        print("Analytics:", analytics.json())

        chat = await client.post(
            "/api/chat",
            headers=headers,
            json={"message": "What is this document about?", "document_ids": []},
        )
        print("Chat:", chat.status_code)
        if chat.status_code != 200:
            print(chat.text)
            return 1
        body = chat.json()
        print("  answer:", (body["answer"] or "")[:200], "...")
        print("  sources:", len(body["sources"]))

        share = await client.post("/api/graph/share", headers=headers)
        if share.status_code == 200:
            print("Graph share:", share.json()["public_url"])

    print("\nLIVE E2E TEST PASSED")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
