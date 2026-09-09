"""Koi Pond is a generative, mostly client-side widget: the pond is drawn
deterministically from a seed, and fish drift as a smooth function of
wall-clock time, so the server only supplies the clock (and local hour, which
opens/closes the lotus flowers).

Optionally each koi represents a Home Assistant entity (via the shared
ha_core plugin, when present): numeric states set relative fish size, binary
"off" states sink the fish. Everything degrades gracefully — with no HA, or
no entities picked, the pond is purely decorative.
"""

from __future__ import annotations

import time
from typing import Any

_BINARY_ON = ("on", "open", "home", "unlocked", "playing", "detected", "true")
_BINARY_OFF = ("off", "closed", "not_home", "away", "locked", "idle", "paused", "standby", "false")


def _core():
    try:
        from flask import current_app

        registry = current_app.config.get("PLUGIN_REGISTRY") or {}
        plugin = registry.get("ha_core")
        return getattr(plugin, "server_module", None)
    except Exception:
        return None


def _fish_from_entities(entities: list[str]) -> list[dict[str, Any]]:
    core = _core()
    if core is None:
        return []
    try:
        if hasattr(core, "is_configured") and not core.is_configured():
            return []
        states = {s.get("entity_id"): s for s in (core.get_states() or [])}
    except Exception:
        return []

    fish: list[dict[str, Any]] = []
    for eid in entities:
        st = states.get(eid) or {}
        attrs = st.get("attributes") or {}
        state = st.get("state")
        name = attrs.get("friendly_name") or eid.split(".")[-1].replace("_", " ")
        unit = attrs.get("unit_of_measurement") or ""
        value: float | None = None
        on: bool | None = None
        display = ""
        if isinstance(state, (int, float)):
            value = float(state)
        elif isinstance(state, str):
            display = state
            try:
                value = float(state)
            except ValueError:
                low = state.lower()
                if low in _BINARY_ON:
                    on = True
                elif low in _BINARY_OFF:
                    on = False
        if value is not None:
            display = f"{round(value, 1):g}"
            if unit:
                display = f"{display} {unit}"
        fish.append({"id": eid, "name": name, "value": value, "on": on, "display": display})

    nums = [f["value"] for f in fish if isinstance(f["value"], (int, float))]
    lo, hi = (min(nums), max(nums)) if nums else (0.0, 1.0)
    for entry in fish:
        v = entry["value"]
        if not isinstance(v, (int, float)) or hi == lo:
            entry["norm"] = 0.5
        else:
            entry["norm"] = (v - lo) / (hi - lo)
    return fish


def fetch(
    options: dict[str, Any], settings: dict[str, Any], *, ctx: dict[str, Any]
) -> dict[str, Any]:
    now = time.time()
    local = time.localtime(now)
    entities = options.get("entities") or []
    if isinstance(entities, str):
        entities = [e.strip() for e in entities.split(",") if e.strip()]
    fish = _fish_from_entities(entities) if entities else []
    return {
        "now_min": int(now // 60),
        "hour": local.tm_hour + local.tm_min / 60.0,
        "fish": fish,
    }


def choices(name: str):
    if name == "entities":
        core = _core()
        if core is not None:
            try:
                if not hasattr(core, "is_configured") or core.is_configured():
                    return core.entity_choices()
            except Exception:
                return []
    return []
