import numpy as np
import pytest

from app import storage
from app.detectors import attendance
from app.detectors.attendance import AttendanceSession, FaceTrack, Vote
from app.detectors.faces import Employee, find_consistent, find_match
from app.detectors.fire_smoke import CONFIRM_FRAMES, HOLD_FRAMES, HazardAlarm
from app.detectors.safety_cap import drop_body_boxes
from app.detectors.session import Source
from app.detectors.yolo import Detection

STRONG = [Detection((0, 0, 50, 50), "fire", 0.6)]
WEAK = [Detection((0, 0, 50, 50), "fire", 0.2)]
FRAME = np.zeros((720, 1280, 3), np.uint8)


def unit(*values) -> np.ndarray:
    vector = np.array(values, np.float32)
    return vector / np.linalg.norm(vector)


ASHA = Employee("1", "Asha", np.array([unit(1, 0, 0), unit(1, 0.1, 0)]))
RAVI = Employee("2", "Ravi", np.array([unit(0, 1, 0), unit(0, 1, 0.1)]))


# Fire and smoke


def test_alarm_needs_strong_frames_in_a_row():
    alarm = HazardAlarm()
    assert not any(alarm.update(frame) for frame in (STRONG, [], STRONG, WEAK, STRONG, []))
    assert [alarm.update(STRONG) for _ in range(CONFIRM_FRAMES + 1)] == [False, True, False]


def test_alarm_survives_flicker_and_starts_again_after_it_ends():
    alarm = HazardAlarm()
    for _ in range(CONFIRM_FRAMES):
        alarm.update(STRONG)
    for frame in ([], WEAK, [], []):
        assert not alarm.update(frame)
    assert alarm.is_active and alarm.detections == WEAK

    for _ in range(HOLD_FRAMES + 1):
        alarm.update([])
    assert alarm.is_quiet and alarm.confidence is None
    alarm.update(STRONG)
    assert alarm.update(STRONG)


# Safety cap


def test_head_and_body_of_one_person_count_once():
    head = Detection((40, 10, 60, 30), "non helmet", 0.6)
    body = Detection((20, 5, 90, 200), "non helmet", 0.7)
    helmet_behind = Detection((70, 40, 85, 55), "helmet", 0.6)
    assert drop_body_boxes([body, head, helmet_behind]) == [head, helmet_behind]


# Attendance


def test_match_needs_similarity_and_a_clear_winner():
    assert find_match(unit(1, 0.05, 0), 80, [ASHA, RAVI])[0] is ASHA
    assert find_match(unit(1, 1, 0), 80, [ASHA, RAVI])[0] is None  # between two people
    assert find_match(unit(0, 0, 1), 80, [ASHA, RAVI])[0] is None
    assert find_match(unit(1, 0, 1.1), 80, [ASHA])[0] is ASHA
    assert find_match(unit(1, 0, 1.1), 30, [ASHA]) == (None, None)  # small faces need more


def test_other_person_is_left_out_of_the_samples():
    samples = np.array([unit(1, 0, 0), unit(0, 0, 1), unit(1, 0.1, 0), unit(1, 0.2, 0)])
    assert find_consistent(samples) == [0, 2, 3]


@pytest.mark.parametrize(
    ("employees", "name", "is_stranger"),
    [
        ([ASHA] * 4, "Asha", False),
        ([ASHA] * 3, None, False),
        ([ASHA, None, ASHA, None, ASHA, None, ASHA, None], None, False),
        ([None] * 4, None, True),
    ],
)
def test_name_needs_several_matching_looks(employees, name, is_stranger):
    track = FaceTrack((0, 0, 50, 50), 0)
    for index, employee in enumerate(employees):
        track.votes.append(Vote(index * 0.33, employee, 0.8 if employee else 0.2))
        track.decide(index * 0.33)
    assert (track.employee.name if track.employee else None) == name
    assert track.is_stranger is is_stranger


class FakeFaces:
    """Asha on the left and a stranger on the right."""

    def setInputSize(self, size):
        pass

    def detect(self, frame):
        return 1, np.array([[100, 100, 80, 80], [900, 100, 80, 80]], np.float32)

    def encode_box(self, frame, box):
        return unit(1, 0, 0) if box[0] < 500 else unit(0, 0, 1)


@pytest.mark.parametrize("is_recording", [False, True])
def test_attendance_marks_only_the_employee(database, monkeypatch, is_recording):
    storage.add_employee("1", "Asha", [(ASHA.samples[0], b"")])
    monkeypatch.setattr(attendance, "create_face_detector", lambda _: FakeFaces())
    session = AttendanceSession(Source("Office", is_recording), FakeFaces(), [ASHA, RAVI])
    for index in range(8):
        result = session.detect(FRAME, index * 0.33)

    assert [box["kind"] for box in result["boxes"]] == ["recognised", "unknown"]
    assert result["boxes"][0]["label"] == "Asha"
    assert [mark["name"] for mark in result["marks"]] == ["Asha"]
    assert result["unknownPeople"] == 1
    assert result["isSaved"] is not is_recording
    [record] = storage.get_attendance(storage.now_text()[:10])
    assert record["status"] == ("notMarked" if is_recording else "present")
