"""Hosted Ultron voice must not try the desktop-only OmniRoute sidecar."""

from __future__ import annotations

from ultron.server import cloud_router, ultron_brain


def test_hosted_web_uses_configured_gemini_key_when_provider_is_not_explicit(
    monkeypatch,
) -> None:
    monkeypatch.setenv("OPENJARVIS_WEB_DEPLOYMENT", "true")
    monkeypatch.delenv("ULTRON_PROVIDER", raising=False)
    monkeypatch.delenv("OMNIROUTE_API_KEY", raising=False)
    monkeypatch.delenv("ULTRON_API_BASE", raising=False)
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    monkeypatch.setattr(
        cloud_router,
        "_load_keys",
        lambda: {"GEMINI_API_KEY": "test-gemini-key"},
    )

    url, headers, model = ultron_brain._endpoint("ultron-free")

    assert (
        url
        == "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
    )
    assert headers == {"Authorization": "Bearer test-gemini-key"}
    assert model == ultron_brain.PROVIDERS["gemini"][2]


def test_desktop_keeps_omniroute_default_even_if_gemini_key_exists(monkeypatch) -> None:
    monkeypatch.delenv("OPENJARVIS_WEB_DEPLOYMENT", raising=False)
    monkeypatch.delenv("ULTRON_PROVIDER", raising=False)
    monkeypatch.delenv("OMNIROUTE_API_KEY", raising=False)
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")

    url, headers, model = ultron_brain._endpoint("ultron-free")

    assert url == f"{ultron_brain.OMNIROUTE}/v1/chat/completions"
    assert headers == {}
    assert model == "ultron-free"
