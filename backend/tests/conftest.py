"""
Pytest configuration — used when you run: pytest tests/ -v

Sets safe defaults so tests can import the app without a full .env file.
"""
import os

os.environ.setdefault("JWT_SECRET", "pytest-secret-change-in-ci-only")
os.environ.setdefault("OPENAI_API_KEY", "sk-test-placeholder")
os.environ.setdefault(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5432/postgres",
)
