from app.detectors.tracker import MAX_MISSED, PersonTracker

WIDTH = 800


def person(x: int) -> tuple[int, int, int, int]:
    return x, 100, x + 80, 300


def test_moving_person_is_counted_once():
    tracker = PersonTracker()
    for x in range(100, 400, 30):
        tracker.update([person(x)], WIDTH)
    assert tracker.total == 1


def test_two_people_are_counted_separately():
    tracker = PersonTracker()
    for _ in range(3):
        tracker.update([person(100), person(600)], WIDTH)
    assert tracker.total == 2


def test_one_frame_false_detection_is_not_counted():
    tracker = PersonTracker()
    tracker.update([person(100)], WIDTH)
    tracker.update([], WIDTH)
    assert tracker.total == 0


def test_person_hidden_for_a_moment_is_not_counted_again():
    tracker = PersonTracker()
    for boxes in ([person(100)], [person(100)], [], [], [person(120)], [person(130)]):
        tracker.update(boxes, WIDTH)
    assert tracker.total == 1


def test_person_who_left_is_forgotten():
    tracker = PersonTracker()
    for boxes in [[person(100)]] * 2 + [[]] * (MAX_MISSED + 1) + [[person(100)]] * 2:
        tracker.update(boxes, WIDTH)
    assert tracker.total == 2


def test_overlapping_duplicate_is_ignored():
    tracker = PersonTracker()
    for _ in range(3):
        tracker.update([person(100), person(110)], WIDTH)
    assert tracker.total == 1
