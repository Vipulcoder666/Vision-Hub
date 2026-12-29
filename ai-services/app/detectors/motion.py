"""Skips the model while the picture is still. This saves most of the CPU on a quiet camera."""

import cv2
import numpy as np

CHANGED_PIXEL = 18
CHANGED_SHARE = 0.002
KEEP_RUNNING_SECONDS = 2.5  # let the count settle after movement stops
REFRESH_SECONDS = 2.0  # still look this often when nothing moves


class MotionGate:
    def __init__(self) -> None:
        self._reference: np.ndarray | None = None
        self._last_motion = self._last_run = float("-inf")

    def should_run(self, frame: np.ndarray, now: float) -> bool:
        small = cv2.resize(frame, (160, 90), interpolation=cv2.INTER_AREA)
        small = cv2.GaussianBlur(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY), (5, 5), 0)

        if self._reference is None:
            moved = True
        else:
            difference = cv2.absdiff(small, self._reference)
            moved = np.count_nonzero(difference > CHANGED_PIXEL) > CHANGED_SHARE * small.size

        if moved:
            self._last_motion = now
        if (
            moved
            or now - self._last_motion < KEEP_RUNNING_SECONDS
            or now - self._last_run >= REFRESH_SECONDS
        ):
            self._reference, self._last_run = small, now
            return True
        return False
