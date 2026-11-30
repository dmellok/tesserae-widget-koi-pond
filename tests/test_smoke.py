"""Smoke tests for koi_pond: fetch() is pure clock + optional HA roster."""

from __future__ import annotations

import importlib.util
import pathlib

spec = importlib.util.spec_from_file_location(
    "koi_pond_server", pathlib.Path(__file__).parent.parent / "server.py"
)
server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)


def test_fetch_default():
    out = server.fetch({}, {}, ctx={})
    assert isinstance(out["now_min"], int)
    assert 0 <= out["hour"] < 24
    assert out["fish"] == []


def test_fetch_entities_without_ha_degrades():
    out = server.fetch({"entities": ["sensor.nope"]}, {}, ctx={})
    assert out["fish"] == []


def test_fish_normalisation(monkeypatch):
    class FakeCore:
        @staticmethod
        def is_configured():
            return True

        @staticmethod
        def get_states():
            return [
                {
                    "entity_id": "sensor.a",
                    "state": "10",
                    "attributes": {"friendly_name": "A", "unit_of_measurement": "kg"},
                },
                {"entity_id": "sensor.b", "state": "30", "attributes": {}},
                {"entity_id": "light.c", "state": "off", "attributes": {}},
            ]

    monkeypatch.setattr(server, "_core", lambda: FakeCore)
    fish = server._fish_from_entities(["sensor.a", "sensor.b", "light.c"])
    assert [f["norm"] for f in fish] == [0.0, 1.0, 0.5]
    assert fish[0]["display"] == "10 kg"
    assert fish[2]["on"] is False


def test_choices_without_ha():
    assert server.choices("entities") == []
    assert server.choices("other") == []


def test_client_keeps_a_still_and_a_live_path():
    """The client draws a still by default and only animates when the host
    says the page is live; both read the same pose function."""
    client = (pathlib.Path(__file__).parent.parent / "client.js").read_text()
    assert "ctx.live === true" in client and "prefers-reduced-motion" in client
    assert "if (!live) return;" in client
    assert client.count("p = pose(k, ") == 2  # the still frame and the live frame
