"""Follows people between frames, so one person is counted once while they stay in view."""

import numpy as np

from app.detectors.person import Box

MAX_MISSED = 9
MAX_DISTANCE = 0.35  # share of the frame width
SAME_PERSON_OVERLAP = 0.45
CONFIRM_FRAMES = 2  # a one-frame false detection is never counted


def overlap(a: Box, b: Box) -> float:
    width = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    height = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    area_a = (a[2] - a[0]) * (a[3] - a[1])
    area_b = (b[2] - b[0]) * (b[3] - b[1])
    return width * height / max(area_a + area_b - width * height, 1)


def centre(box: Box) -> tuple[float, float]:
    return (box[0] + box[2]) / 2, (box[1] + box[3]) / 2


class PersonTracker:
    def __init__(self) -> None:
        self.total = 0
        self._tracks: list[dict] = []

    def update(self, boxes: list[Box], frame_width: int) -> None:
        for track in self._tracks:
            track["missed"] += 1

        unmatched = set(range(len(boxes)))
        if self._tracks and boxes:
            old = np.array([centre(track["box"]) for track in self._tracks])
            new = np.array([centre(box) for box in boxes])
            distances = np.linalg.norm(old[:, None] - new[None], axis=2)
            matched_tracks = set()

            # Closest pairs first.
            for flat_index in distances.argsort(axis=None):
                track_index, box_index = divmod(int(flat_index), len(boxes))
                if distances[track_index, box_index] > MAX_DISTANCE * frame_width:
                    break
                if track_index in matched_tracks or box_index not in unmatched:
                    continue
                matched_tracks.add(track_index)
                unmatched.discard(box_index)
                self._see(self._tracks[track_index], boxes[box_index])

        visible = [track["box"] for track in self._tracks if track["missed"] == 0]
        for box_index in sorted(unmatched):
            box = boxes[box_index]
            if any(overlap(box, other) > SAME_PERSON_OVERLAP for other in visible):
                continue
            visible.append(box)
            track = {"seen": 0}
            self._tracks.append(track)
            self._see(track, box)

        self._tracks = [track for track in self._tracks if track["missed"] <= MAX_MISSED]

    def _see(self, track: dict, box: Box) -> None:
        track.update(box=box, missed=0, seen=track["seen"] + 1)
        if track["seen"] == CONFIRM_FRAMES:
            self.total += 1
