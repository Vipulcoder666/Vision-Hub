from app.detectors.tracker import MAX_MISSED, ObjectTracker
from app.detectors.yolo import Detection

WIDTH = 800


def person(x: int, label: str = "person") -> Detection:
    return Detection((x, 100, x + 80, 300), label, 0.9)


def test_moving_person_is_counted_once():
    tracker = ObjectTracker()
    for x in range(100, 400, 30):
        tracker.update([person(x)], WIDTH)
    assert len(tracker.confirmed) == 1


def test_two_people_are_counted_separately():
    tracker = ObjectTracker()
    for _ in range(3):
        tracker.update([person(100), person(600)], WIDTH)
    assert len(tracker.confirmed) == 2


def test_one_frame_false_detection_is_not_counted():
    tracker = ObjectTracker()
    tracker.update([person(100)], WIDTH)
    tracker.update([], WIDTH)
    assert len(tracker.confirmed) == 0


def test_person_hidden_for_a_moment_is_not_counted_again():
    tracker = ObjectTracker()
    for boxes in ([person(100)], [person(100)], [], [], [person(120)], [person(130)]):
        tracker.update(boxes, WIDTH)
    assert len(tracker.confirmed) == 1


def test_person_who_left_is_forgotten():
    tracker = ObjectTracker()
    for boxes in [[person(100)]] * 2 + [[]] * (MAX_MISSED + 1) + [[person(100)]] * 2:
        tracker.update(boxes, WIDTH)
    assert len(tracker.confirmed) == 2


def test_overlapping_duplicate_is_ignored():
    tracker = ObjectTracker()
    for _ in range(3):
        tracker.update([person(100), person(110)], WIDTH)
    assert len(tracker.confirmed) == 1


def test_label_is_decided_by_most_frames():
    tracker = ObjectTracker()
    for label in ("helmet", "non helmet", "helmet", "helmet"):
        tracker.update([person(100, label)], WIDTH)
    assert [track.label for track in tracker.confirmed] == ["helmet"]
