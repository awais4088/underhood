"""An in-process sliding-window rate limiter for sign-in and sign-up attempts.

One per app (`app.state.auth_limiter`, created in main.py), so each test app starts clean. It lives in
memory: with several backend processes, move it to a shared store such as Redis.
"""

import time
from collections import deque
from collections.abc import Callable
from threading import Lock

SWEEP_EVERY = 1000  # hits between sweeps of keys whose attempts have all expired


class SlidingWindowLimiter:
    def __init__(self, attempts: int, window_seconds: float, clock: Callable[[], float] = time.monotonic):
        self.attempts = attempts
        self.window = window_seconds
        self._clock = clock
        self._hits: dict[str, deque[float]] = {}
        self._lock = Lock()
        self._calls = 0

    def hit(self, *keys: str) -> int:
        """Record one attempt under every key, unless any key is at its limit. Returns 0 when the
        attempt is allowed, otherwise the seconds until the busiest key frees a slot (nothing is
        recorded then)."""
        with self._lock:
            now = self._clock()
            self._maybe_sweep(now)
            windows = [self._window(key, now) for key in keys]
            full = [w for w in windows if len(w) >= self.attempts]
            if full:
                return max(int(w[0] + self.window - now) + 1 for w in full)
            for w in windows:
                w.append(now)
            return 0

    def clear(self) -> None:
        with self._lock:
            self._hits.clear()

    def _window(self, key: str, now: float) -> deque[float]:
        window = self._hits.setdefault(key, deque())
        while window and window[0] <= now - self.window:
            window.popleft()
        return window

    def _maybe_sweep(self, now: float) -> None:
        self._calls += 1
        if self._calls % SWEEP_EVERY:
            return
        for key in [k for k, w in self._hits.items() if not w or w[-1] <= now - self.window]:
            del self._hits[key]
