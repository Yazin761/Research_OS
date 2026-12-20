"""
Phase 4 integration tests — require live services (Postgres, Redis, Chroma, worker).

Run when everything is up:
  pytest tests/test_phase4_integration.py -v -m integration

Skipped by default so normal pytest runs stay fast and offline-safe.
"""

import pytest

pytestmark = pytest.mark.integration


@pytest.mark.skip(reason="Enable when running full stack: pytest -m integration")
def test_placeholder_full_stack_upload_and_chat():
    """Replace with real integration test or use scripts/live_e2e.py manually."""
    assert True
