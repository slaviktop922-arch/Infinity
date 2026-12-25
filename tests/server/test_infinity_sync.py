"""Cross-account and cross-assistant tests for Infinity sync storage."""

# ruff: noqa: E402, I001

from __future__ import annotations

import pytest

pytest.importorskip("fastapi")

from fastapi import FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from ultron.server.auth_middleware import AuthMiddleware
from ultron.server.auth_sessions import SESSION_COOKIE, issue_session
from ultron.server.sync_router import create_sync_router


API_KEY = "infinity-sync-test-key"


def _enable_google(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("INFINITY_MULTIUSER_ENABLED", "true")
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "sync-client.apps.googleusercontent.com")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "sync-client-secret")
    monkeypatch.setenv(
        "GOOGLE_REDIRECT_URI",
        "https://infinity.example/api/auth/google/callback",
    )


def _app() -> FastAPI:
    app = FastAPI()
    app.add_middleware(AuthMiddleware, api_key=API_KEY)
    app.include_router(create_sync_router())
    return app


def _login(client: TestClient, subject: str) -> None:
    client.cookies.set(
        SESSION_COOKIE,
        issue_session(subject, f"{subject}@example.com", API_KEY),
    )


def test_sync_state_isolated_by_google_account_and_assistant(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path,
):
    _enable_google(monkeypatch)
    monkeypatch.setenv("OPENJARVIS_HOME", str(tmp_path / "infinity"))

    with TestClient(_app()) as client:
        _login(client, "google-user-a")
        jarvis_headers = {"X-Infinity-Assistant": "jarvis"}
        ultron_headers = {"X-Infinity-Assistant": "ultron"}

        first = client.put(
            "/api/sync/state",
            headers=jarvis_headers,
            json={
                "version": 1,
                "settings": {"theme": "dark"},
                "conversations": {"conversation-a": {"id": "conversation-a"}},
                "activeId": "conversation-a",
            },
        )
        assert first.status_code == 200
        assert first.json()["revision"] == 1

        jarvis_state = client.get("/api/sync/state", headers=jarvis_headers)
        assert jarvis_state.status_code == 200
        assert jarvis_state.json()["state"]["activeId"] == "conversation-a"

        # The same Google account gets a separate Ultron sync database.
        ultron_state = client.get("/api/sync/state", headers=ultron_headers)
        assert ultron_state.status_code == 200
        assert ultron_state.json() is None

        # A different Google account cannot read the first account's state.
        _login(client, "google-user-b")
        other_user_state = client.get("/api/sync/state", headers=jarvis_headers)
        assert other_user_state.status_code == 200
        assert other_user_state.json() is None
