"""Ports (interfaces) the application layer depends on; adapters live in ``infrastructure``."""

from typing import Protocol


class DependencyCheck(Protocol):
    """A readiness probe for one external dependency (database, cache, model store …)."""

    @property
    def name(self) -> str:
        """Stable identifier reported by ``/readyz``."""
        ...

    def check(self) -> None:
        """Return normally when the dependency is usable; raise any exception otherwise."""
        ...
