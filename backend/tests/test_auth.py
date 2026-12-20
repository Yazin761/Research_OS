import uuid
from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from app.api.deps import get_current_user
from app.core.database import get_db
from app.main import app
from app.models.user import User

client = TestClient(app)


class FakeSession:
    def __init__(self):
        self.users_by_email: dict[str, User] = {}
        self._pending_lookup: User | None = None

    def query(self, model):
        assert model is User
        return self

    def filter(self, *args, **kwargs):
        return self

    def first(self):
        return self._pending_lookup

    def add(self, user: User):
        self.users_by_email[user.email] = user

    def commit(self):
        pass

    def refresh(self, user: User):
        if not getattr(user, "id", None):
            user.id = uuid.uuid4()
        if not getattr(user, "created_at", None):
            user.created_at = datetime.now(timezone.utc)


@pytest.fixture
def fake_db():
    return FakeSession()


def test_register_and_login_flow(fake_db):
    def override_db():
        yield fake_db

    app.dependency_overrides[get_db] = override_db
    try:
        email = "phase4_test@example.com"
        password = "testpass123"

        fake_db._pending_lookup = None
        register = client.post(
            "/api/auth/register",
            json={"email": email, "password": password},
        )
        assert register.status_code == 201
        assert register.json()["email"] == email

        fake_db._pending_lookup = fake_db.users_by_email[email]
        duplicate = client.post(
            "/api/auth/register",
            json={"email": email, "password": password},
        )
        assert duplicate.status_code == 400

        fake_db._pending_lookup = fake_db.users_by_email[email]
        login = client.post(
            "/api/auth/login",
            data={"username": email, "password": password},
        )
        assert login.status_code == 200
        token = login.json()["access_token"]

        user = fake_db.users_by_email[email]
        app.dependency_overrides[get_current_user] = lambda: user
        me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert me.status_code == 200
        assert me.json()["email"] == email
    finally:
        app.dependency_overrides.clear()
