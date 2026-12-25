"""Tests for Infinity's Google-authenticated multi-user boundary."""

# ruff: noqa: E402, I001

from __future__ import annotations

import hashlib

import pytest

fastapi = pytest.importorskip("fastapi")
from fastapi import FastAPI, Request  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from ultron.core.paths import get_config_dir  # noqa: E402
from ultron.server.auth_middleware import AuthMiddleware  # noqa: E402
from ultron.server.auth_sessions import (  # noqa: E402
    SESSION_COOKIE,
    google_auth_enabled,
    issue_session,
    verify_session,
)


API_KEY = "infinity-test-api-key"


def _enable_google(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("INFINITY_MULTIUSER_ENABLED", "true")
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "test-client.apps.googleusercontent.com")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "test-client-secret")
    monkeypatch.setenv(
        "GOOGLE_REDIRECT_URI",
        "https://infinity.example/api/auth/google/callback",
    )


def _app() -> FastAPI:
    app = FastAPI()
    app.add_middleware(AuthMiddleware, api_key=API_KEY)

    @app.get("/api/auth/session")
    async def auth_session():
        return {"enabled": True}

    @app.get("/v1/account")
    async def account(request: Request):
        return {
            "subject": request.state.user_id,
            "email": request.state.user_email,
            "config_dir": str(get_config_dir()),
        }

    return app


def test_google_auth_requires_all_configuration(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.delenv("INFINITY_MULTIUSER_ENABLED", raising=False)
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    monkeypatch.delenv("GOOGLE_CLIENT_SECRET", raising=False)
    monkeypatch.delenv("GOOGLE_REDIRECT_URI", raising=False)
    assert google_auth_enabled(API_KEY) is False

    _enable_google(monkeypatch)
    assert google_auth_enabled(API_KEY) is True
    assert google_auth_enabled("") is False


def test_signed_google_session_is_verified_and_expires():
    token = issue_session(
        "google-subject",
        "Person@Example.com",
        API_KEY,
        now=1_000,
    )
    assert verify_session(token, API_KEY, now=1_001) == {
        "sub": "google-subject",
        "email": "person@example.com",
    }
    assert verify_session(token, API_KEY, now=1_000 + 12 * 60 * 60) is None
    assert verify_session(token + "tampered", API_KEY, now=1_001) is None
    assert verify_session(token, "another-api-key", now=1_001) is None


def test_google_session_is_required_even_when_api_key_is_present(
    monkeypatch: pytest.MonkeyPatch,
):
    _enable_google(monkeypatch)
    with TestClient(_app()) as client:
        # The API key alone no longer impersonates a Google account.
        denied = client.get(
            "/v1/account",
            headers={"Authorization": f"Bearer {API_KEY}"},
        )
        assert denied.status_code == 401
        assert denied.json()["detail"] == "Google sign-in required"

        # Auth bootstrap routes remain reachable before a session exists.
        assert client.get("/api/auth/session").status_code == 200


@pytest.mark.parametrize("assistant", ["jarvis", "ultron"])
def test_google_session_scopes_runtime_path_by_assistant(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path,
    assistant: str,
):
    _enable_google(monkeypatch)
    monkeypatch.setenv("OPENJARVIS_HOME", str(tmp_path / "infinity"))
    subject = "google-subject-isolated"
    token = issue_session(subject, "person@example.com", API_KEY)

    with TestClient(_app()) as client:
        client.cookies.set(SESSION_COOKIE, token)
        response = client.get(
            "/v1/account",
            headers={"X-Infinity-Assistant": assistant},
        )

    assert response.status_code == 200
    payload = response.json()
    subject_hash = hashlib.sha256(subject.encode()).hexdigest()
    assert payload["subject"] == subject
    assert payload["config_dir"].endswith(
        f"users/{subject_hash}/assistants/{assistant}"
    )

def test_shared_ultron_exposes_only_public_tools_and_private_memory(
    monkeypatch: pytest.MonkeyPatch,
):
    _enable_google(monkeypatch)
    monkeypatch.setenv("OPENJARVIS_API_KEY", API_KEY)

    from ultron.server.ultron_brain import _all_tools, _guard_prompt

    names = {
        tool["function"]["name"]
        for tool in _all_tools()
    }
    assert names == {"get_weather", "web_search", "remember", "forget", "recall"}
    prompt = _guard_prompt().lower()
    assert "gmail" not in prompt
    assert "desktop" not in prompt
    assert "device" in prompt
