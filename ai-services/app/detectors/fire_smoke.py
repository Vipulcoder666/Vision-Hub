"""Raises alerts for visible fire and smoke."""

import cv2
import numpy as np

from app import storage
from app.detectors.faces import create_face_detector
from app.detectors.motion import MotionGate
from app.detectors.session import DetectionSession, Source, to_box
from app.detectors.yolo import Box, Detection, YoloDetector

CONFIDENCE = 0.15  # keeps an active alarm on
START_CONFIDENCE = 0.35  # needed to start one
NMS_THRESHOLD = 0.45
CONFIRM_FRAMES = 2
HOLD_FRAMES = 10
HAZARDS = ("fire", "smoke")


class HazardAlarm:
    """Starts on a few strong frames in a row, then ends only after several empty ones.

    This stops both one-frame false alarms and an alarm that flickers on and off.
    """

    def __init__(self) -> None:
        self.is_active = False
        self.detections: list[Detection] = []
        self._streak = 0
        self._empty_frames = 0

    @property
    def is_quiet(self) -> bool:
        return not self.is_active and self._streak == 0

    def update(self, detections: list[Detection]) -> bool:
        """Returns True on the frame where the alarm starts."""
        started = False
        if not self.is_active:
            is_strong = any(item.confidence >= START_CONFIDENCE for item in detections)
            self._streak = self._streak + 1 if is_strong else 0
            if self._streak < CONFIRM_FRAMES:
                return False
            self.is_active = started = True

        if detections:
            self.detections, self._empty_frames = detections, 0
        else:
            self._empty_frames += 1
            if self._empty_frames > HOLD_FRAMES:
                self.is_active, self.detections, self._streak = False, [], 0
        return started

    @property
    def confidence(self) -> float | None:
        return max((item.confidence for item in self.detections), default=None)


class FaceSmokeFilter:
    """Drops smoke boxes that lie on a face, because dim skin can look like smoke."""

    # Close faces are only found in small pictures, so two sizes are checked.
    SIZES = (480, 240)
    MIN_FACE_SCORE = 0.8  # smoke itself can score up to 0.78 as a "face"
    MIN_OVERLAP = 0.8

    def __init__(self) -> None:
        self._detector = create_face_detector(self.MIN_FACE_SCORE)

    def apply(self, frame: np.ndarray, detections: list[Detection]) -> list[Detection]:
        if not any(item.label == "smoke" for item in detections):
            return detections
        faces = self._find_faces(frame)
        return [
            item
            for item in detections
            if item.label != "smoke"
            or not any(self._share_inside(item.box, face) >= self.MIN_OVERLAP for face in faces)
        ]

    def _find_faces(self, frame: np.ndarray) -> list[np.ndarray]:
        height, width = frame.shape[:2]
        faces = []
        for size in self.SIZES:
            scale = min(1.0, size / max(height, width))
            small = cv2.resize(frame, (max(1, round(width * scale)), max(1, round(height * scale))))
            self._detector.setInputSize((small.shape[1], small.shape[0]))
            _, found = self._detector.detect(small)
            if found is not None:
                faces.extend(found[:, :4] / scale)
        return faces

    @staticmethod
    def _share_inside(box: Box, face: np.ndarray) -> float:
        x, y, face_width, face_height = face
        width = max(0, min(box[2], x + face_width) - max(box[0], x))
        height = max(0, min(box[3], y + face_height) - max(box[1], y))
        return width * height / max(1, (box[2] - box[0]) * (box[3] - box[1]))


class FireSmokeSession(DetectionSession):
    # Small, distant flames need more detail than people do.
    frame_width = 960

    def __init__(self, source: Source, detector: YoloDetector) -> None:
        super().__init__(source)
        self._detector = detector
        self._face_filter = FaceSmokeFilter()
        self._motion = MotionGate()
        self._alarms = {hazard: HazardAlarm() for hazard in HAZARDS}
        self._alerts: list[dict] = []

    def detect(self, frame: np.ndarray, now: float) -> dict:
        # Once something is suspected every frame counts, even if the picture is still.
        is_quiet = all(alarm.is_quiet for alarm in self._alarms.values())
        if self._motion.should_run(frame, now) or not is_quiet:
            self._update_alarms(self._face_filter.apply(frame, self._detector.detect(frame)))

        return {
            "boxes": [
                to_box(item.box, hazard, item.confidence)
                for hazard, alarm in self._alarms.items()
                for item in alarm.detections
            ],
            "fireConfidence": self._confidence("fire"),
            "smokeConfidence": self._confidence("smoke"),
            "alerts": self._alerts,
        }

    def summary(self) -> dict:
        return {"alerts": len(self._alerts)}

    def _update_alarms(self, detections: list[Detection]) -> None:
        for hazard, alarm in self._alarms.items():
            if alarm.update([item for item in detections if item.label == hazard]):
                alert = storage.add_alert(hazard, round(alarm.confidence, 2), self.source.label)
                self._alerts = [alert, *self._alerts]

    def _confidence(self, hazard: str) -> float | None:
        confidence = self._alarms[hazard].confidence
        return None if confidence is None else round(confidence, 2)
