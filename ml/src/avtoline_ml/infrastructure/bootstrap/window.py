"""Collection window in local time (spec section 9: around the clock by default)."""

from collections.abc import Callable
from datetime import UTC, datetime, time
from zoneinfo import ZoneInfo


class DailyWindow:
    """``CollectionWindow`` adapter; may wrap midnight (23:00-05:00). Start == end: all day."""

    def __init__(
        self,
        start: time,
        end: time,
        timezone: str,
        *,
        now: Callable[[], datetime] = lambda: datetime.now(UTC),
    ) -> None:
        self._start, self._end = start, end
        self._tz = ZoneInfo(timezone)
        self._now = now

    def is_open(self) -> bool:
        local = self._now().astimezone(self._tz).time()
        if self._start == self._end:
            return True
        if self._start < self._end:
            return self._start <= local < self._end
        return local >= self._start or local < self._end


class AlwaysOpen:
    """For an explicitly approved manual run outside the window (``--ignore-window``)."""

    def is_open(self) -> bool:
        return True
