"""Health endpoint behaviour when the database probe fails."""

import json

import app.main as main_module


def test_health_returns_503_when_database_is_down(monkeypatch):
    class BrokenEngine:
        def connect(self):
            raise RuntimeError("database unavailable")

    monkeypatch.setattr(main_module, "engine", BrokenEngine())

    # FastAPI route handlers are plain coroutines; call it directly.
    import asyncio

    response = asyncio.run(main_module.health_check())

    assert response.status_code == 503
    body = json.loads(response.body)
    assert body["status"] == "degraded"
    assert body["database"] == "error"


def test_liveness_ignores_database(monkeypatch):
    """A keep-alive ping must succeed even when the database probe would fail."""

    class BrokenEngine:
        def connect(self):
            raise RuntimeError("database unavailable")

    monkeypatch.setattr(main_module, "engine", BrokenEngine())

    import asyncio

    assert asyncio.run(main_module.liveness()) == {"status": "ok"}
