"""
Phase 4 security tests — no database required.
Run later with: pytest tests/test_phase4_security.py -v
"""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

PROTECTED = [
    ("GET", "/api/documents"),
    ("POST", "/api/chat"),
    ("GET", "/api/graph"),
    ("GET", "/api/analytics"),
    ("POST", "/api/graph/share"),
]


def test_protected_routes_reject_missing_token():
    for method, path in PROTECTED:
        response = client.request(method, path, json={} if method == "POST" else None)
        assert response.status_code in (401, 403), f"{method} {path} -> {response.status_code}"


def test_public_graph_does_not_require_auth():
    response = client.get("/api/graph/public/nonexistent-token")
    assert response.status_code in (404, 410)


def test_health_is_public():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["version"] == "0.4.0"
