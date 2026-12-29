"""Recognises employees and marks them present."""

import math
from dataclasses import dataclass, field

import cv2
import numpy as np

from app import storage
from app.detectors.faces import (
    MIN_FACE_SIZE,
    Box,
    Employee,
    FaceEncoder,
    create_face_detector,
    find_match,
)
from app.detectors.motion import MotionGate
from app.detectors.session import DetectionSession, Source, to_box
from app.detectors.tracker import overlap

FACE_SCORE = 0.75
DETECTION_WIDTH = 1280
STRANGER_BELOW = 0.50  # a clear face this unlike everybody is a stranger

# A name is accepted only when the same face keeps matching it.
CONFIRM_VOTES = 4
CONFIRM_SHARE = 0.6
CONFIRM_SECONDS = 0.8
VOTE_SECONDS = 5.0
TRACK_SECONDS = 2.5


@dataclass
class Vote:
    time: float
    employee: Employee | None
    score: float


@dataclass
class FaceTrack:
    box: Box
    seen_at: float
    votes: list[Vote] = field(default_factory=list)
    employee: Employee | None = None
    score: float | None = None
    is_stranger: bool = False

    def decide(self, now: float) -> None:
        """Updates who this is. A name stays while the person briefly looks away."""
        self.votes = [vote for vote in self.votes if now - vote.time <= VOTE_SECONDS]
        if len(self.votes) < CONFIRM_VOTES:
            return

        ids = [vote.employee.id for vote in self.votes if vote.employee]
        if not ids:
            average = sum(vote.score for vote in self.votes) / len(self.votes)
            self.employee, self.score = None, None
            self.is_stranger = average < STRANGER_BELOW
            return

        best_id = max(set(ids), key=ids.count)
        matches = [vote for vote in self.votes if vote.employee and vote.employee.id == best_id]
        if (
            len(matches) >= CONFIRM_VOTES
            and len(matches) / len(self.votes) >= CONFIRM_SHARE
            and matches[-1].time - matches[0].time >= CONFIRM_SECONDS
        ):
            self.employee = matches[-1].employee
            self.score = sum(vote.score for vote in matches) / len(matches)
            self.is_stranger = False
        elif self.employee and self.employee.id not in ids:
            self.employee, self.score = None, None


def closeness(a: Box, b: Box) -> float:
    """Overlap of two boxes, or a small score when a face moved less than its own size."""
    shared = overlap(a, b)
    if shared > 0.1:
        return shared
    size = max(a[2] - a[0], b[2] - b[0], 1)
    distance = math.hypot((a[0] + a[2] - b[0] - b[2]) / 2, (a[1] + a[3] - b[1] - b[3]) / 2) / size
    area_ratio = (a[2] - a[0]) * (a[3] - a[1]) / max((b[2] - b[0]) * (b[3] - b[1]), 1)
    return 0.1 * (1 - distance) if distance < 0.8 and 0.6 < area_ratio < 1.7 else 0.0


class AttendanceSession(DetectionSession):
    # Faces need far more detail than bodies.
    frame_width = 1920

    def __init__(self, source: Source, encoder: FaceEncoder, employees: list[Employee]) -> None:
        super().__init__(source)
        self._encoder = encoder
        self._employees = employees
        self._detector = create_face_detector(FACE_SCORE)
        self._motion = MotionGate()
        self._tracks: list[FaceTrack] = []
        self._current: list[FaceTrack] = []
        self._marks: dict[str, dict] = {}
        self._unknown_people = 0

    def detect(self, frame: np.ndarray, now: float) -> dict:
        self._tracks = [track for track in self._tracks if now - track.seen_at <= TRACK_SECONDS]
        if self._motion.should_run(frame, now) or self._tracks:
            self._current = self._follow(self._find_faces(frame), now)
            self._vote(frame, now)
            for track in self._current:
                self._decide(track, now)

        return {
            "boxes": [self._to_box(track) for track in self._current],
            "peopleInFrame": len(self._current),
            "unknownPeople": self._unknown_people,
            "marks": list(self._marks.values()),
            # Recordings only test recognition. They never change the register.
            "isSaved": not self.source.is_recording,
        }

    def summary(self) -> dict:
        return {"recognised": len(self._marks), "unknownPeople": self._unknown_people}

    def _find_faces(self, frame: np.ndarray) -> list[Box]:
        height, width = frame.shape[:2]
        scale = min(1.0, DETECTION_WIDTH / width)
        small = frame
        if scale < 1:
            size = (round(width * scale), round(height * scale))
            small = cv2.resize(frame, size, interpolation=cv2.INTER_AREA)
        self._detector.setInputSize((small.shape[1], small.shape[0]))
        _, faces = self._detector.detect(small)

        boxes = []
        for x, y, face_width, face_height in [] if faces is None else faces[:, :4] / scale:
            box = (
                max(0, int(x)),
                max(0, int(y)),
                min(width, int(x + face_width)),
                min(height, int(y + face_height)),
            )
            if min(box[2] - box[0], box[3] - box[1]) >= MIN_FACE_SIZE:
                boxes.append(box)
        return boxes

    def _follow(self, boxes: list[Box], now: float) -> list[FaceTrack]:
        """Returns the track of each box, starting new ones for new faces."""
        pairs = sorted(
            (
                (closeness(track.box, box), track_index, box_index)
                for track_index, track in enumerate(self._tracks)
                for box_index, box in enumerate(boxes)
            ),
            reverse=True,
        )
        matches: dict[int, FaceTrack] = {}
        used = set()
        for score, track_index, box_index in pairs:
            if score > 0 and track_index not in used and box_index not in matches:
                used.add(track_index)
                matches[box_index] = self._tracks[track_index]

        current = []
        for box_index, box in enumerate(boxes):
            track = matches.get(box_index)
            if track is None:
                track = FaceTrack(box, now)
                self._tracks.append(track)
            track.box, track.seen_at = box, now
            current.append(track)
        return current

    def _vote(self, frame: np.ndarray, now: float) -> None:
        looks = []
        for track in self._current:
            embedding = self._encoder.encode_box(frame, track.box)
            if embedding is None:
                continue  # too small, unclear or sideways: no vote at all
            face_size = min(track.box[2] - track.box[0], track.box[3] - track.box[1])
            employee, score = find_match(embedding, face_size, self._employees)
            if score is not None:
                looks.append((track, employee, score))

        # One employee cannot be two faces in the same picture, so only the best match counts.
        best_scores: dict[str, float] = {}
        for _, employee, score in looks:
            if employee:
                best_scores[employee.id] = max(score, best_scores.get(employee.id, 0))
        for track, employee, score in looks:
            if employee and score < best_scores[employee.id]:
                employee = None
            track.votes.append(Vote(now, employee, score))

    def _decide(self, track: FaceTrack, now: float) -> None:
        was_stranger = track.is_stranger
        track.decide(now)
        if track.is_stranger and not was_stranger:
            self._unknown_people += 1
        if track.employee and track.employee.id not in self._marks:
            self._marks[track.employee.id] = storage.mark_attendance(
                track.employee,
                round(track.score, 2),
                self.source.label,
                save=not self.source.is_recording,
            )

    @staticmethod
    def _to_box(track: FaceTrack) -> dict:
        if track.employee:
            return to_box(track.box, "recognised", track.score, track.employee.name)
        if track.is_stranger:
            return to_box(track.box, "unknown", None)
        return to_box(track.box, "checking", None)
