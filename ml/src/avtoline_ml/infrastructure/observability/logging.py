"""Structured logging (structlog → JSON) with a PII scrubber.

Rule (docs/ml/OPERATIONS.md §4): raw listing text, phone numbers, e-mails, tokens and seller ids are
never logged. The scrubber is the last line of defence; callers must not pass such values at all.
"""

import logging
import re
import sys
from collections.abc import Mapping, MutableMapping
from typing import Any, Final

import structlog

REDACTED: Final = "[REDACTED]"

# Keys whose values are always redacted, wherever they appear in an event.
SENSITIVE_KEYS: Final = frozenset(
    {
        "authorization",
        "x-internal-token",
        "token",
        "internal_token",
        "password",
        "secret",
        "description",
        "text",
        "phone",
        "email",
        "seller_id",
        "user_id",
        "contact_phone",
        "contact_email",
    }
)

_PHONE = re.compile(r"(?<!\d)(?:\+?994|0)[\s\-()]*\d{2}(?:[\s\-()]*\d){7}(?!\d)")
_EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")


def _scrub_value(value: Any) -> Any:
    if isinstance(value, str):
        return _EMAIL.sub(REDACTED, _PHONE.sub(REDACTED, value))
    if isinstance(value, Mapping):
        return {
            k: REDACTED if str(k).lower() in SENSITIVE_KEYS else _scrub_value(v)
            for k, v in value.items()
        }
    if isinstance(value, list | tuple):
        return type(value)(_scrub_value(v) for v in value)
    return value


def scrub_pii(_: Any, __: str, event_dict: MutableMapping[str, Any]) -> MutableMapping[str, Any]:
    """structlog processor: redact sensitive keys and phone/e-mail patterns in values."""
    for key in list(event_dict):
        if key.lower() in SENSITIVE_KEYS:
            event_dict[key] = REDACTED
        else:
            event_dict[key] = _scrub_value(event_dict[key])
    return event_dict


def configure_logging(*, level: str, json: bool, service: str) -> None:
    """Configure structlog and route stdlib logging (uvicorn, alembic) through it."""
    shared: list[structlog.types.Processor] = [
        structlog.contextvars.merge_contextvars,
        structlog.stdlib.add_log_level,
        structlog.processors.TimeStamper(fmt="iso", utc=True),
        structlog.processors.CallsiteParameterAdder(
            {structlog.processors.CallsiteParameter.MODULE}
        ),
        scrub_pii,
    ]
    renderer: structlog.types.Processor = (
        structlog.processors.JSONRenderer() if json else structlog.dev.ConsoleRenderer()
    )
    structlog.configure(
        processors=[*shared, structlog.processors.format_exc_info, renderer],
        wrapper_class=structlog.make_filtering_bound_logger(logging.getLevelName(level)),
        logger_factory=structlog.PrintLoggerFactory(sys.stdout),
        cache_logger_on_first_use=False,
    )
    structlog.contextvars.bind_contextvars(service=service)

    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(
        structlog.stdlib.ProcessorFormatter(
            foreign_pre_chain=shared,
            processors=[
                structlog.stdlib.ProcessorFormatter.remove_processors_meta,
                renderer,
            ],
        )
    )
    root = logging.getLogger()
    root.handlers[:] = [handler]
    root.setLevel(level)
    for name in ("uvicorn", "uvicorn.error", "uvicorn.access"):
        logging.getLogger(name).handlers[:] = []
        logging.getLogger(name).propagate = True
