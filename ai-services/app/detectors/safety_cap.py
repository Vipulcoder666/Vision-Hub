"""Counts people with and without a safety helmet."""

import numpy as np

from app.detectors.motion import MotionGate
from app.detectors.session import DetectionSession, Source, to_box
from app.detectors.tracker import ObjectTracker
from app.detectors.yolo import Detection, YoloDetector

CONFIDENCE = 0.40
NMS_THRESHOLD = 0.45
HELMET = "helmet"
NO_HELMET = "non helmet"


INSIDE = 0.8


def drop_body_boxes(detections: list[Detection]) -> list[Detection]:
    """The model sometimes marks both the head and the whole body. Only the head is kept."""

    def contains(body: Detection, head: Detection) -> bool:
        if body is head or body.label != head.label:
            return False
        (x1, y1, x2, y2), (a1, b1, a2, b2) = body.box, head.box
        shared = max(0, min(x2, a2) - max(x1, a1)) * max(0, min(y2, b2) - max(y1, b1))
        head_area = (a2 - a1) * (b2 - b1)
        return (x2 - x1) * (y2 - y1) > 2 * head_area and shared >= INSIDE * head_area

    return [
        item for item in detections if not any(contains(item, other) for other in detections)
    ]


class SafetyCapSession(DetectionSession):
    def __init__(self, source: Source, detector: YoloDetector) -> None:
        super().__init__(source)
        self._detector = detector
        self._tracker = ObjectTracker()
        self._motion = MotionGate()
        self._people: list[Detection] = []

    def detect(self, frame: np.ndarray, now: float) -> dict:
        if self._motion.should_run(frame, now):
            self._people = drop_body_boxes(self._detector.detect(frame))
            self._tracker.update(self._people, frame.shape[1])

        scores = [person.confidence for person in self._people]
        return {
            "boxes": [
                to_box(
                    person.box, "helmet" if person.label == HELMET else "noHelmet", person.confidence
                )
                for person in self._people
            ],
            "confidence": round(sum(scores) / len(scores), 2) if scores else None,
            **self.summary(),
        }

    def summary(self) -> dict:
        labels = [track.label for track in self._tracker.confirmed]
        return {"withHelmet": labels.count(HELMET), "withoutHelmet": labels.count(NO_HELMET)}
