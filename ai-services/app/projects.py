"""The detection projects this service can run."""

from collections.abc import Callable
from dataclasses import dataclass
from functools import lru_cache

from app import config, storage
from app.detectors import fire_smoke, human_detection, safety_cap
from app.detectors.attendance import AttendanceSession
from app.detectors.faces import FaceEncoder
from app.detectors.session import DetectionSession, SessionError, Source
from app.detectors.yolo import YoloDetector

FACE_MODELS = ("yunet.onnx", "sface.onnx")


@lru_cache
def load_detector(model: str, confidence: float, nms_threshold: float) -> YoloDetector:
    return YoloDetector(config.MODELS_DIR / model, config.AI_THREADS, confidence, nms_threshold)


@lru_cache
def load_face_encoder() -> FaceEncoder:
    return FaceEncoder()


def create_human_detection(source: Source) -> DetectionSession:
    detector = load_detector(
        "yolo11s_rect.onnx", human_detection.CONFIDENCE, human_detection.NMS_THRESHOLD
    )
    return human_detection.HumanDetectionSession(source, detector)


def create_attendance(source: Source) -> DetectionSession:
    employees = storage.load_faces()
    if not employees:
        raise SessionError("Add your employees and their photos first.")
    return AttendanceSession(source, load_face_encoder(), employees)


def create_fire_smoke(source: Source) -> DetectionSession:
    detector = load_detector("fire_smoke.onnx", fire_smoke.CONFIDENCE, fire_smoke.NMS_THRESHOLD)
    return fire_smoke.FireSmokeSession(source, detector)


def create_safety_cap(source: Source) -> DetectionSession:
    detector = load_detector("safety_cap.onnx", safety_cap.CONFIDENCE, safety_cap.NMS_THRESHOLD)
    return safety_cap.SafetyCapSession(source, detector)


@dataclass(frozen=True)
class Project:
    models: tuple[str, ...]
    create_session: Callable[[Source], DetectionSession]

    def missing_models(self) -> list[str]:
        return [name for name in self.models if not (config.MODELS_DIR / name).exists()]

    def check_models(self) -> None:
        missing = self.missing_models()
        if missing:
            raise SessionError(
                f"Model file missing: {', '.join(missing)}. See the models section of the README."
            )


PROJECTS = {
    "human-detection": Project(("yolo11s_rect.onnx",), create_human_detection),
    "attendance": Project(FACE_MODELS, create_attendance),
    "fire-smoke-detection": Project(("fire_smoke.onnx", "yunet.onnx"), create_fire_smoke),
    "safety-cap-detection": Project(("safety_cap.onnx",), create_safety_cap),
}
