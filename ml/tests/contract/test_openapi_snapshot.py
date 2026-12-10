"""API-06: the internal API contract changes only with a reviewed snapshot update.

Regenerate after an intended change:  UPDATE_SNAPSHOTS=1 uv run pytest tests/contract
"""

import json
import os
from collections.abc import Callable
from pathlib import Path

from fastapi import FastAPI

SNAPSHOT = Path(__file__).with_name("openapi.json")


def _render(app: FastAPI) -> str:
    return json.dumps(app.openapi(), indent=2, sort_keys=True) + "\n"


def test_openapi_matches_snapshot(app_factory: Callable[..., FastAPI]) -> None:
    current = _render(app_factory())
    if os.environ.get("UPDATE_SNAPSHOTS") == "1":
        SNAPSHOT.write_text(current, encoding="utf-8")
    assert SNAPSHOT.exists(), "snapshot missing — run with UPDATE_SNAPSHOTS=1 and review the diff"
    assert current == SNAPSHOT.read_text(encoding="utf-8"), (
        "internal API changed — review, then run with UPDATE_SNAPSHOTS=1 and commit openapi.json"
    )


def test_openapi__every_internal_route_requires_the_token(
    app_factory: Callable[..., FastAPI],
) -> None:
    app = app_factory()
    for route in app.routes:
        path = getattr(route, "path", "")
        if path.startswith("/internal/"):
            deps = [d.call for d in getattr(route, "dependant").dependencies]  # noqa: B009
            assert any(getattr(d, "__name__", "") == "require_internal_token" for d in deps), path
