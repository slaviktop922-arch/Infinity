from ultron.assistant_profiles import (
    DEFAULT_ASSISTANT,
    load_assistant_prompt,
    normalize_assistant_id,
)


def test_unknown_assistant_id_defaults_to_jarvis():
    assert normalize_assistant_id(None) == DEFAULT_ASSISTANT
    assert normalize_assistant_id("unknown") == "jarvis"
    assert normalize_assistant_id("../secrets") == "jarvis"


def test_supported_assistant_ids_are_case_insensitive():
    assert normalize_assistant_id("JARVIS") == "jarvis"
    assert normalize_assistant_id("UlTrOn") == "ultron"


def test_infinity_personas_are_separate():
    jarvis = load_assistant_prompt("jarvis")
    ultron = load_assistant_prompt("ultron")

    assert "You are Jarvis" in jarvis
    assert "You are Ultron" in ultron
    assert jarvis != ultron
