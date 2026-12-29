"""The parts every detection session shares."""

import time
import uuid
from collections import deque
from dataclasses import dataclass

import numpy as np

from app.detectors.yolo import Box


class SessionError(Exception):
    """The message is shown to the user, so it must never contain a camera address."""


@dataclass(frozen=True)
class Source:
    label: str
    # A video file. Attendance must not mark people from a recording.
    is_recording: bool = False


def to_box(box: Box, kind: str, confidence: float | None, label: str | None = None) -> dict:
    x1, y1, x2, y2 = box
    return {
        "x1": x1,
        "y1": y1,
        "x2": x2,
        "y2": y2,
        "kind": kind,
        "label": label,
        "confidence": None if confidence is None else round(confidence, 2),
    }


class DetectionSession:
    """Subclasses set `frame_width` and implement `detect` and `summary`."""

    # Frames are reduced to this width before detection.
    frame_width = 640

    def __init__(self, source: Source) -> None:
        self.id = str(uuid.uuid4())
        self.source = source
        self._frame_times: deque[float] = deque(maxlen=10)

    @property
    def has_frames(self) -> bool:
        return bool(self._frame_times)

    def process(self, frame: np.ndarray) -> dict:
        now = time.monotonic()
        self._frame_times.append(now)
        height, width = frame.shape[:2]
        return {
            "type": "result",
            "sessionId": self.id,
            "frameWidth": width,
            "frameHeight": height,
            "framesPerSecond": self._frame_rate(),
            **self.detect(frame, now),
        }

    def detect(self, frame: np.ndarray, now: float) -> dict:
        raise NotImplementedError

    def summary(self) -> dict:
        """Saved in the history when the session ends."""
        raise NotImplementedError

    def _frame_rate(self) -> float | None:
        if len(self._frame_times) < 2:
            return None
        elapsed = self._frame_times[-1] - self._frame_times[0]
        return round((len(self._frame_times) - 1) / elapsed, 1) if elapsed > 0 else None
