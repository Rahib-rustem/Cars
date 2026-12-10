"""Collection window, catalogue file reader and settings for the bootstrap collector."""

import json
from datetime import UTC, datetime, time
from pathlib import Path

import pytest
from pydantic import ValidationError

from avtoline_ml.config import BootstrapSettings
from avtoline_ml.infrastructure.bootstrap.catalogue_file import catalogue_models
from avtoline_ml.infrastructure.bootstrap.window import AlwaysOpen, DailyWindow


def at(hour: int, minute: int = 0) -> datetime:
    """UTC instant that is ``hour:minute`` in Baku (UTC+4)."""
    return datetime(2026, 12, 10, (hour - 4) % 24, minute, tzinfo=UTC)


@pytest.mark.parametrize(
    ("hour", "minute", "expected"),
    [(0, 59, False), (1, 0, True), (6, 59, True), (7, 0, False), (14, 0, False)],
)
def test_window__open_only_between_01_and_07_baku(hour: int, minute: int, expected: bool) -> None:
    window = DailyWindow(time(1), time(7), "Asia/Baku", now=lambda: at(hour, minute))
    assert window.is_open() is expected


@pytest.mark.parametrize(("hour", "expected"), [(22, False), (23, True), (2, True), (5, False)])
def test_window__may_wrap_midnight(hour: int, expected: bool) -> None:
    window = DailyWindow(time(23), time(5), "Asia/Baku", now=lambda: at(hour))
    assert window.is_open() is expected


@pytest.mark.parametrize("hour", [0, 3, 12, 23])
def test_window__default_settings_are_around_the_clock(
    monkeypatch: pytest.MonkeyPatch, hour: int
) -> None:
    monkeypatch.setenv("ML_BOOTSTRAP_SOURCE_BASE_URL", "https://src.example")
    monkeypatch.setenv("ML_BOOTSTRAP_REF_KEY", "k" * 32)
    boot = BootstrapSettings()
    window = DailyWindow(boot.window_start, boot.window_end, boot.timezone, now=lambda: at(hour))
    assert window.is_open()


def test_always_open() -> None:
    assert AlwaysOpen().is_open()


def test_catalogue_models__most_listed_makes_first_models_from_groups_too(tmp_path: Path) -> None:
    path = tmp_path / "catalog.json"
    path.write_text(
        json.dumps(
            {
                "makes": [
                    {"id": 1, "adCount": 5, "models": [{"id": 10}]},
                    {
                        "id": 2,
                        "adCount": 50,
                        "models": [{"id": 20}],
                        "modelGroups": [{"models": [{"id": 21}, {"id": 20}]}],
                    },
                    {"id": 3, "adCount": 0, "models": [{"id": 30}]},
                    {"id": 4, "models": [{"id": "x"}]},
                ]
            }
        ),
        encoding="utf-8",
    )
    assert catalogue_models(path) == [("2", "20"), ("2", "21"), ("1", "10")]
    assert catalogue_models(path, top_makes=1) == [("2", "20"), ("2", "21")]


def test_settings__key_and_https_required(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ML_BOOTSTRAP_SOURCE_BASE_URL", "https://src.example")
    monkeypatch.setenv("ML_BOOTSTRAP_REF_KEY", "k" * 32)
    assert BootstrapSettings().hourly_cap == 450
    monkeypatch.setenv("ML_BOOTSTRAP_REF_KEY", "short")
    with pytest.raises(ValidationError, match="at least"):
        BootstrapSettings()
    monkeypatch.setenv("ML_BOOTSTRAP_REF_KEY", "k" * 32)
    monkeypatch.setenv("ML_BOOTSTRAP_SOURCE_BASE_URL", "http://src.example")
    with pytest.raises(ValidationError, match="https"):
        BootstrapSettings()
