"""Validated assistant profiles for the Infinity Jarvis/Ultron switch."""

from __future__ import annotations

import logging
from functools import lru_cache
from pathlib import Path

logger = logging.getLogger(__name__)

DEFAULT_ASSISTANT = "jarvis"
SUPPORTED_ASSISTANTS = frozenset({"jarvis", "ultron"})

_PERSONA_ROOT = (
    Path(__file__).resolve().parents[2]
    / "configs"
    / "infinity"
    / "personas"
)


def normalize_assistant_id(value: str | None) -> str:
    """Return a supported assistant ID; unknown values safely fall back to Jarvis."""
    candidate = (value or "").strip().lower()
    return candidate if candidate in SUPPORTED_ASSISTANTS else DEFAULT_ASSISTANT


@lru_cache(maxsize=2)
def load_assistant_prompt(assistant_id: str) -> str:
    """Load a persona prompt only for a supported assistant ID."""
    normalized = normalize_assistant_id(assistant_id)
    prompt_path = _PERSONA_ROOT / f"{normalized}.md"
    try:
        return prompt_path.read_text(encoding="utf-8").strip()
    except OSError:
        logger.warning("Infinity persona prompt is unavailable: %s", prompt_path)
        return ""
