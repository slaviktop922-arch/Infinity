"""In-memory bridge between the hosted Ultron brain and its connected browser HUD.

The browser extension never connects to the model provider. The authenticated web
HUD polls this broker and relays one command to the locally installed extension.
"""

from __future__ import annotations

import queue
import threading
import time
import uuid
from typing import Any

_PENDING: queue.Queue[dict[str, Any]] = queue.Queue()
_LOCK = threading.Lock()
_WAITING: dict[str, tuple[threading.Event, dict[str, Any]]] = {}


def dispatch(action: dict[str, Any], timeout: float = 75.0) -> dict[str, Any]:
    command_id = uuid.uuid4().hex
    done = threading.Event()
    slot: dict[str, Any] = {}
    with _LOCK:
        _WAITING[command_id] = (done, slot)
    _PENDING.put({"id": command_id, "action": action, "created": time.time()})
    try:
        if not done.wait(timeout):
            return {
                "ok": False,
                "error": (
                    "Chrome Pilot did not respond in time. Keep the Ultron web tab "
                    "open and make sure the Chrome extension is enabled."
                ),
            }
        return slot.get(
            "result", {"ok": False, "error": "Chrome Pilot returned no result."}
        )
    finally:
        with _LOCK:
            _WAITING.pop(command_id, None)


def take_next() -> dict[str, Any] | None:
    # A tool call may time out while still queued. Never execute an expired command.
    while True:
        try:
            command = _PENDING.get_nowait()
        except queue.Empty:
            return None
        with _LOCK:
            if command["id"] in _WAITING:
                return command


def complete(command_id: str, result: dict[str, Any]) -> bool:
    with _LOCK:
        waiting = _WAITING.get(command_id)
        if waiting is None:
            return False
        done, slot = waiting
        slot["result"] = result
        done.set()
        return True
