"""Turns frames into the results shown on the Human Detection page."""

import time
from collections import deque

import numpy as np

from app.detectors.motion import MotionGate
from app.detectors.person import PersonDetector
from app.detectors.tracker import PersonTracker

SMOOTHING_FRAMES = 5


class HumanDetectionSession:
    def __init__(self, detector: PersonDetector) -> None:
        self._detector = detector
        self._tracker = PersonTracker()
        self._motion = MotionGate()
        self._recent_counts: deque[int] = deque(maxlen=SMOOTHING_FRAMES)
        self._frame_times: deque[float] = deque(maxlen=10)
        self._people: list = []

    def process(self, frame: np.ndarray) -> dict:
        now = time.monotonic()
        height, width = frame.shape[:2]
        self._frame_times.append(now)

        if self._motion.should_run(frame, now):
            self._people = self._detector.detect(frame)
            self._tracker.update([box for box, _ in self._people], width)
            self._recent_counts.append(len(self._people))

        # The most common recent count hides one-frame misses.
        counts = list(self._recent_counts)
        people_in_frame = max(reversed(counts), key=counts.count)
        scores = [score for _, score in self._people]

        return {
            "type": "result",
            "frameWidth": width,
            "frameHeight": height,
            "boxes": [
                {"x1": x1, "y1": y1, "x2": x2, "y2": y2, "confidence": round(score, 2)}
                for (x1, y1, x2, y2), score in self._people
            ],
            "peopleInFrame": people_in_frame,
            "totalPeople": self._tracker.total,
            "confidence": round(sum(scores) / len(scores), 2) if scores else None,
            "framesPerSecond": self._frame_rate(),
        }

    def _frame_rate(self) -> float | None:
        if len(self._frame_times) < 2:
            return None
        elapsed = self._frame_times[-1] - self._frame_times[0]
        return round((len(self._frame_times) - 1) / elapsed, 1) if elapsed > 0 else None
