"""Follows objects between frames, so each one is counted once while it stays in view."""

from collections import Counter
from dataclasses import dataclass, field

import numpy as np

from app.detectors.yolo import Box, Detection

MAX_MISSED = 9
MAX_DISTANCE = 0.35  # share of the frame width
SAME_OBJECT_OVERLAP = 0.45
CONFIRM_FRAMES = 2  # a one-frame false detection is never counted


@dataclass
class Track:
    box: Box
    labels: Counter = field(default_factory=Counter)
    missed: int = 0

    @property
    def label(self) -> str:
        """The label seen most often, so one wrong frame does not change the count."""
        return self.labels.most_common(1)[0][0]


def overlap(a: Box, b: Box) -> float:
    width = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    height = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    area_a = (a[2] - a[0]) * (a[3] - a[1])
    area_b = (b[2] - b[0]) * (b[3] - b[1])
    return width * height / max(area_a + area_b - width * height, 1)


def centre(box: Box) -> tuple[float, float]:
    return (box[0] + box[2]) / 2, (box[1] + box[3]) / 2


class ObjectTracker:
    def __init__(self) -> None:
        self.confirmed: list[Track] = []
        self._active: list[Track] = []

    def update(self, detections: list[Detection], frame_width: int) -> None:
        for track in self._active:
            track.missed += 1

        unmatched = set(range(len(detections)))
        if self._active and detections:
            old = np.array([centre(track.box) for track in self._active])
            new = np.array([centre(detection.box) for detection in detections])
            distances = np.linalg.norm(old[:, None] - new[None], axis=2)
            matched_tracks = set()

            # Closest pairs first.
            for flat_index in distances.argsort(axis=None):
                track_index, index = divmod(int(flat_index), len(detections))
                if distances[track_index, index] > MAX_DISTANCE * frame_width:
                    break
                if track_index in matched_tracks or index not in unmatched:
                    continue
                matched_tracks.add(track_index)
                unmatched.discard(index)
                self._see(self._active[track_index], detections[index])

        visible = [track.box for track in self._active if track.missed == 0]
        for index in sorted(unmatched):
            box = detections[index].box
            if any(overlap(box, other) > SAME_OBJECT_OVERLAP for other in visible):
                continue
            visible.append(box)
            track = Track(box)
            self._active.append(track)
            self._see(track, detections[index])

        self._active = [track for track in self._active if track.missed <= MAX_MISSED]

    def _see(self, track: Track, detection: Detection) -> None:
        track.box = detection.box
        track.missed = 0
        track.labels[detection.label] += 1
        if track.labels.total() == CONFIRM_FRAMES:
            self.confirmed.append(track)
