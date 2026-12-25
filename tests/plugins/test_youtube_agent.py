from pathlib import Path

from ultron.plugins import youtube_agent


def test_plugin_is_disabled_by_default_and_persists_state(monkeypatch, tmp_path):
    monkeypatch.setattr(youtube_agent, "get_config_dir", lambda: tmp_path)
    monkeypatch.delenv("OPENJARVIS_YOUTUBE_AGENT", raising=False)

    assert youtube_agent.is_enabled() is False
    youtube_agent.set_enabled(True)
    assert youtube_agent.is_enabled() is True
    youtube_agent.set_enabled(False)
    assert youtube_agent.is_enabled() is False


def test_plugin_environment_flag_is_supported(monkeypatch, tmp_path):
    monkeypatch.setattr(youtube_agent, "get_config_dir", lambda: tmp_path)
    monkeypatch.setenv("OPENJARVIS_YOUTUBE_AGENT", "true")
    assert youtube_agent.is_enabled() is True


def test_bundled_youtube_skill_has_frontmatter():
    skill = Path(__file__).parents[2] / "src/ultron/skills/data/youtube-agent/SKILL.md"
    content = skill.read_text(encoding="utf-8")
    assert content.startswith("---\\n")
    assert "name: youtube-agent" in content
    assert "youtube_search" in content
