"""Counts people."""

from collections import deque

import numpy as np

from app.detectors.motion import MotionGate
from app.detectors.session import DetectionSession, Source, to_box
from app.detectors.tracker import ObjectTracker
from app.detectors.yolo import Detection, YoloDetector

CONFIDENCE = 0.40
NMS_THRESHOLD = 0.20
SMOOTHING_FRAMES = 5


def is_person(detection: Detection) -> bool:
    x1, y1, x2, y2 = detection.box
    # Very thin boxes are usually poles or door frames.
    return detection.label == "person" and x2 - x1 >= 0.25 * (y2 - y1)


class HumanDetectionSession(DetectionSession):
    def __init__(self, source: Source, detector: YoloDetector) -> None:
        super().__init__(source)
        self._detector = detector
        self._tracker = ObjectTracker()
        self._motion = MotionGate()
        self._recent_counts: deque[int] = deque(maxlen=SMOOTHING_FRAMES)
        self._people: list[Detection] = []

    def detect(self, frame: np.ndarray, now: float) -> dict:
        if self._motion.should_run(frame, now):
            self._people = [item for item in self._detector.detect(frame) if is_person(item)]
            self._tracker.update(self._people, frame.shape[1])
            self._recent_counts.append(len(self._people))

        # The most common recent count hides one-frame misses.
        counts = list(self._recent_counts)
        scores = [person.confidence for person in self._people]
        return {
            "boxes": [to_box(person.box, "person", person.confidence) for person in self._people],
            "peopleInFrame": max(reversed(counts), key=counts.count),
            "confidence": round(sum(scores) / len(scores), 2) if scores else None,
            **self.summary(),
        }

    def summary(self) -> dict:
        return {"totalPeople": len(self._tracker.confirmed)}
