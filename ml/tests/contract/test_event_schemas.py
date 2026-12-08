"""ML-INT-01: the outbox event contract in contracts/ml-events is consistent and enforced.

The schemas are shared with Spring. These tests make sure that:
- every schema is a valid draft 2020-12 schema with the agreed `$id`;
- every event type has a schema and at least one valid and one invalid example;
- valid examples pass and invalid examples fail for exactly the intended reason;
- schema enums match the Java enums they mirror, so a new Spring constant cannot slip through.
"""

import json
import re
from pathlib import Path
from typing import Any

import pytest
from jsonschema import Draft202012Validator, FormatChecker

REPO_ROOT = Path(__file__).resolve().parents[3]
CONTRACTS = REPO_ROOT / "contracts" / "ml-events"
EXAMPLES_VALID = CONTRACTS / "examples" / "valid"
EXAMPLES_INVALID = CONTRACTS / "examples" / "invalid"
JAVA_ROOT = REPO_ROOT / "backend" / "src" / "main" / "java" / "com" / "cars"

ENVELOPE = "envelope"
EVENT_TYPES = (
    "listing.submitted",
    "moderation.decided",
    "admin.decided",
    "listing.erased",
    "user.erased",
)

# Each invalid example carries exactly one defect; this is the JSON Schema keyword it must trip.
INVALID_EXPECTED_KEYWORD = {
    "listing.submitted.v1.media-url.json": "pattern",
    "listing.submitted.v1.path-traversal.json": "pattern",
    "listing.submitted.v1.contact-phone-leak.json": "additionalProperties",
    "listing.submitted.v1.unknown-fuel.json": "enum",
    "listing.submitted.v1.zero-revision.json": "minimum",
    "moderation.decided.v1.admin-stage.json": "enum",
    "moderation.decided.v1.raw-message.json": "additionalProperties",
    "moderation.decided.v1.confidence-out-of-range.json": "maximum",
    "admin.decided.v1.review-decision.json": "enum",
    "listing.erased.v1.bad-timestamp.json": "format",
    "user.erased.v1.listing-reason.json": "enum",
    "envelope.v1.unknown-type.json": "enum",
    "envelope.v1.bad-uuid.json": "format",
}

EXAMPLE_NAME = re.compile(r"^(?P<schema>[a-z]+(?:\.[a-z]+)?)\.v(?P<version>\d+)\.[a-z0-9-]+\.json$")


def _load(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def _schema_path(name: str, version: int) -> Path:
    return CONTRACTS / f"{name}.v{version}.schema.json"


def _validator_for_example(example: Path) -> Draft202012Validator:
    match = EXAMPLE_NAME.match(example.name)
    assert match, f"example name must be <schema>.v<N>.<case>.json: {example.name}"
    schema = _load(_schema_path(match["schema"], int(match["version"])))
    return Draft202012Validator(schema, format_checker=FormatChecker())


def _schema_files() -> list[Path]:
    return sorted(CONTRACTS.glob("*.schema.json"))


def _ids(paths: list[Path]) -> list[str]:
    return [p.name for p in paths]


SCHEMAS = _schema_files()
VALID = sorted(EXAMPLES_VALID.glob("*.json"))
INVALID = sorted(EXAMPLES_INVALID.glob("*.json"))


def test_contracts_directory_is_found() -> None:
    assert CONTRACTS.is_dir(), CONTRACTS
    assert SCHEMAS
    assert VALID
    assert INVALID


@pytest.mark.parametrize("path", SCHEMAS, ids=_ids(SCHEMAS))
def test_schema__is_valid_draft_2020_12_with_agreed_id(path: Path) -> None:
    schema = _load(path)
    Draft202012Validator.check_schema(schema)
    name, version = re.fullmatch(r"(.+)\.v(\d+)\.schema\.json", path.name).groups()  # type: ignore[union-attr]
    assert schema["$id"] == f"urn:avtoline:ml-events:{name}:v{version}"


@pytest.mark.parametrize("path", SCHEMAS, ids=_ids(SCHEMAS))
def test_schema__every_object_is_closed(path: Path) -> None:
    def walk(node: Any, where: str) -> None:
        if isinstance(node, dict):
            if node.get("type") == "object" and "properties" in node:
                closed = node.get("additionalProperties") is False
                is_envelope_payload = path.name.startswith(ENVELOPE) and where.endswith("payload")
                assert closed or is_envelope_payload, f"{path.name}: open object at {where}"
            for key, value in node.items():
                walk(value, f"{where}/{key}")
        elif isinstance(node, list):
            for index, value in enumerate(node):
                walk(value, f"{where}/{index}")

    walk(_load(path), "#")


def test_every_event_type_has_a_v1_schema_and_the_envelope_lists_exactly_them() -> None:
    for event_type in EVENT_TYPES:
        assert _schema_path(event_type, 1).is_file(), event_type
    envelope = _load(_schema_path(ENVELOPE, 1))
    assert tuple(envelope["properties"]["eventType"]["enum"]) == EVENT_TYPES
    on_disk = {p.name.split(".v")[0] for p in SCHEMAS} - {ENVELOPE}
    assert on_disk == set(EVENT_TYPES)


@pytest.mark.parametrize("event_type", EVENT_TYPES)
def test_every_event_type_has_valid_and_invalid_examples(event_type: str) -> None:
    assert any(p.name.startswith(f"{event_type}.v") for p in VALID), event_type
    assert any(p.name.startswith(f"{event_type}.v") for p in INVALID), event_type


@pytest.mark.parametrize("path", VALID, ids=_ids(VALID))
def test_valid_example__passes(path: Path) -> None:
    errors = sorted(_validator_for_example(path).iter_errors(_load(path)), key=str)
    assert not errors, [f"{'/'.join(map(str, e.absolute_path))}: {e.message}" for e in errors]


@pytest.mark.parametrize("path", VALID, ids=_ids(VALID))
def test_valid_example__contains_no_url(path: Path) -> None:
    assert "://" not in path.read_text(encoding="utf-8")


def test_every_invalid_example_declares_its_defect() -> None:
    assert set(_ids(INVALID)) == set(INVALID_EXPECTED_KEYWORD)


@pytest.mark.parametrize("path", INVALID, ids=_ids(INVALID))
def test_invalid_example__fails_for_exactly_the_intended_reason(path: Path) -> None:
    errors = list(_validator_for_example(path).iter_errors(_load(path)))
    assert errors, f"{path.name} unexpectedly validates"
    assert {e.validator for e in errors} == {INVALID_EXPECTED_KEYWORD[path.name]}


def test_envelope_example__payload_validates_against_its_event_schema() -> None:
    for path in VALID:
        if not path.name.startswith(f"{ENVELOPE}."):
            continue
        envelope = _load(path)
        schema = _load(_schema_path(envelope["eventType"], envelope["schemaVersion"]))
        validator = Draft202012Validator(schema, format_checker=FormatChecker())
        validator.validate(envelope["payload"])


# ── Parity with the Java enums the schemas mirror ──────────────────────────────

JAVA_ENUM_PARITY = [
    # (Java file, schema, JSON pointer to the enum, values excluded on purpose)
    ("car/FuelType.java", "listing.submitted", "$defs/vehicle/properties/fuelType", set()),
    ("car/Transmission.java", "listing.submitted", "$defs/vehicle/properties/transmission", set()),
    ("car/CarCondition.java", "listing.submitted", "$defs/vehicle/properties/condition", set()),
    ("car/PriceCurrency.java", "listing.submitted", "$defs/price/properties/currency", set()),
    ("car/MileageUnit.java", "listing.submitted", "$defs/vehicle/properties/mileageUnit", set()),
    ("media/MediaType.java", "listing.submitted", "$defs/media/properties/kind", set()),
    # ADMIN decisions travel as admin.decided, never as moderation.decided.
    ("ai/ModerationStage.java", "moderation.decided", "properties/stage", {"ADMIN"}),
    ("ai/ModerationDecision.java", "moderation.decided", "properties/decision", set()),
]


def _java_enum_constants(path: Path) -> set[str]:
    source = path.read_text(encoding="utf-8")
    source = re.sub(r"//[^\n]*|/\*.*?\*/", "", source, flags=re.DOTALL)
    body = re.search(r"\benum\s+\w+\s*\{(?P<body>[^;}]*)", source)
    assert body, f"no enum body in {path}"
    return {
        re.match(r"\s*(\w+)", item).group(1)  # type: ignore[union-attr]
        for item in body["body"].split(",")
        if item.strip()
    }


def _pointer(document: Any, pointer: str) -> Any:
    for part in pointer.split("/"):
        document = document[part]
    return document


@pytest.mark.parametrize(
    ("java_file", "schema_name", "pointer", "excluded"),
    JAVA_ENUM_PARITY,
    ids=[row[0] for row in JAVA_ENUM_PARITY],
)
def test_schema_enum_matches_java_enum(
    java_file: str, schema_name: str, pointer: str, excluded: set[str]
) -> None:
    java = JAVA_ROOT / java_file
    if not java.is_file():
        pytest.skip(f"backend source not present: {java_file}")
    schema_values = {
        v for v in _pointer(_load(_schema_path(schema_name, 1)), pointer)["enum"] if v is not None
    }
    assert schema_values == _java_enum_constants(java) - excluded
