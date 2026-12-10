"""Internal-token authentication (docs/ml/API_CONTRACT.md §2)."""

import hmac
from collections.abc import Iterable

from pydantic import SecretStr

TOKEN_HEADER = "X-Internal-Token"  # noqa: S105 — header name, not a secret


def token_is_valid(presented: str | None, accepted: Iterable[SecretStr]) -> bool:
    """Constant-time check against every accepted token (no early exit on the first match)."""
    if not presented:
        return False
    candidate = presented.encode()
    matched = False
    for token in accepted:
        matched |= hmac.compare_digest(candidate, token.get_secret_value().encode())
    return matched
