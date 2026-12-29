"""Finds faces with YuNet and compares them with SFace."""

import threading
from dataclasses import dataclass

import cv2
import numpy as np

from app import config

FACE_MODEL = config.MODELS_DIR / "yunet.onnx"
RECOGNITION_MODEL = config.MODELS_DIR / "sface.onnx"

MATCH = 0.60  # similarity needed to accept a name
MARGIN = 0.10  # the best employee must beat the second best by this much
MIN_FACE_SIZE = 24  # smaller faces are not identified
SMALL_FACE_SIZE = 40  # blurred at this size, so a name needs a stronger match
SMALL_FACE_MATCH = 0.70
MIN_FACE_SCORE = 0.80
SAME_PERSON = 0.40  # photos of one employee must agree at least this much
DIFFERENT_PERSON = 0.55  # two employees must never be this similar
SAME_PHOTO = 0.97

MIN_ENROLLED_FACE_SIZE = 60
PADDING = 0.4  # added around a face before it is encoded, as a share of its size
ENCODED_FACE_SIZE = 200  # YuNet places its landmarks badly on very large faces

Box = tuple[int, int, int, int]


class PhotoError(ValueError):
    """The message tells the user what is wrong with the photo."""


@dataclass(frozen=True)
class Employee:
    id: str
    name: str
    samples: np.ndarray  # one normalised embedding per row


def create_face_detector(min_score: float) -> cv2.FaceDetectorYN:
    return cv2.FaceDetectorYN.create(str(FACE_MODEL), "", (320, 320), min_score, 0.3, 5000)


def normalise(embedding: np.ndarray) -> np.ndarray:
    vector = np.asarray(embedding, dtype=np.float32).flatten()
    return vector / max(float(np.linalg.norm(vector)), 1e-9)


def shrink(image: np.ndarray, scale: float) -> np.ndarray:
    if scale >= 1:
        return image
    return cv2.resize(image, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)


def is_frontal(face: np.ndarray) -> bool:
    """False for strong side views: the nose must sit between the eyes."""
    right_eye, left_eye, nose = float(face[4]), float(face[6]), float(face[8])
    if abs(left_eye - right_eye) < 0.2 * float(face[2]):
        return False
    return 0.1 < (nose - right_eye) / (left_eye - right_eye) < 0.9


def find_consistent(samples: np.ndarray) -> list[int]:
    """Indexes of the samples that agree with each other, leaving out another person's photo."""
    keep = list(range(len(samples)))
    similarity = samples @ samples.T
    while len(keep) >= 3:
        agreement = [np.median([similarity[i, j] for j in keep if j != i]) for i in keep]
        worst = int(np.argmin(agreement))
        if agreement[worst] >= SAME_PERSON:
            return keep
        keep.pop(worst)
    if len(keep) == 2 and similarity[keep[0], keep[1]] < SAME_PERSON:
        return []
    return keep


class FaceEncoder:
    """Turns a face into an embedding. Enrolment and recognition both use this."""

    def __init__(self) -> None:
        self._recogniser = cv2.FaceRecognizerSF.create(str(RECOGNITION_MODEL), "")
        self._detector = create_face_detector(0.6)
        self._lock = threading.Lock()

    def encode_box(self, frame: np.ndarray, box: Box) -> np.ndarray | None:
        """Embedding of the face in `box`, or None if it is too small, unclear or sideways."""
        if min(box[2] - box[0], box[3] - box[1]) < MIN_FACE_SIZE:
            return None
        with self._lock:
            padding = int((box[2] - box[0]) * PADDING), int((box[3] - box[1]) * PADDING)
            found = self._find_centred_face(frame, box, padding)
            if found is None or found[1][-1] < MIN_FACE_SCORE or not is_frontal(found[1]):
                return None
            return normalise(self._recogniser.feature(self._recogniser.alignCrop(*found)))

    def encode_photo(self, photo: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        """Returns (embedding, face picture), or raises PhotoError."""
        with self._lock:
            faces, scale = self._find_photo_faces(photo)
            if not faces:
                raise PhotoError("No clear face found")

            faces.sort(key=lambda face: face[2] * face[3], reverse=True)
            face = faces[0]
            if len(faces) > 1 and faces[1][2] * faces[1][3] > 0.4 * face[2] * face[3]:
                raise PhotoError("More than one person in the photo")
            if not is_frontal(face):
                raise PhotoError("Face is turned sideways")
            if min(face[2], face[3]) / scale < MIN_ENROLLED_FACE_SIZE:
                raise PhotoError("Face is too small. Use a closer photo")

            x, y, width, height = (float(value) / scale for value in face[:4])
            # The final crop comes from the full photo, which is sharper.
            box = (int(x), int(y), int(x + width), int(y + height))
            padding = int(max(box[2] - box[0], box[3] - box[1]) * PADDING)
            found = self._find_centred_face(photo, box, (padding, padding))
            if found is None or found[1][-1] < MIN_FACE_SCORE:
                raise PhotoError("No clear face found")
            aligned = self._recogniser.alignCrop(*found)
            return normalise(self._recogniser.feature(aligned)), aligned

    def _detect(self, image: np.ndarray) -> list[np.ndarray]:
        self._detector.setInputSize((image.shape[1], image.shape[0]))
        _, faces = self._detector.detect(image)
        return [] if faces is None else list(faces)

    def _find_photo_faces(self, photo: np.ndarray) -> tuple[list[np.ndarray], float]:
        """Tries a few sizes, because YuNet misses faces that fill a large phone photo."""
        for size in (640, 320, 1280):
            scale = min(1.0, size / max(photo.shape[:2]))
            faces = [
                face for face in self._detect(shrink(photo, scale)) if face[-1] >= MIN_FACE_SCORE
            ]
            if faces and max(max(face[2], face[3]) for face in faces) <= 300:
                return faces, scale
        return [], 1.0

    def _find_centred_face(
        self, image: np.ndarray, box: Box, padding: tuple[int, int]
    ) -> tuple[np.ndarray, np.ndarray] | None:
        """Crops around `box` and finds its face again. A neighbour in the crop is ignored."""
        x1, y1, x2, y2 = box
        size = max(x2 - x1, y2 - y1)
        left, top = max(0, x1 - padding[0]), max(0, y1 - padding[1])
        crop = image[top : y2 + padding[1], left : x2 + padding[0]]
        if crop.size == 0:
            return None

        scale = min(1.0, ENCODED_FACE_SIZE / size)
        crop = shrink(crop, scale)
        centre_x = ((x1 + x2) / 2 - left) * scale
        centre_y = ((y1 + y2) / 2 - top) * scale

        def distance(face: np.ndarray) -> float:
            return float(
                np.hypot(face[0] + face[2] / 2 - centre_x, face[1] + face[3] / 2 - centre_y)
            )

        face = min(self._detect(crop), key=distance, default=None)
        if face is None or distance(face) >= 0.35 * size * scale:
            return None
        return crop, face


def find_match(
    embedding: np.ndarray, face_size: int, employees: list[Employee]
) -> tuple[Employee | None, float | None]:
    """Returns (employee, similarity). The employee is None for a stranger.

    The similarity is None when the face is too blurred to judge.
    """
    ranked = []
    for employee in employees:
        # The two best photos together, so one wrong photo cannot decide alone.
        best = np.sort(employee.samples @ embedding)[::-1][:2]
        ranked.append((float(best.mean()), employee))
    ranked.sort(key=lambda item: item[0], reverse=True)

    score, employee = ranked[0]
    second = ranked[1][0] if len(ranked) > 1 else -1.0
    is_small = face_size < SMALL_FACE_SIZE
    if score >= (SMALL_FACE_MATCH if is_small else MATCH) and score - second >= MARGIN:
        return employee, score
    return None, None if is_small else score
