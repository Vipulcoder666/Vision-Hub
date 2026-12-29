import cv2
import numpy as np
import pytest

from app import employees, storage
from app.detectors.faces import Employee, PhotoError

ORIGIN = {"origin": "http://localhost:5173"}
FACE = np.zeros((112, 112, 3), np.uint8)


def embedding(person: int, photo: int = 0) -> np.ndarray:
    """Photos of one person are similar, and photos of two people are not."""
    vector = np.zeros(128, np.float32)
    vector[person], vector[20 + person * 10 + photo] = 1, 0.5
    return vector / np.linalg.norm(vector)


class FakeEncoder:
    """Reads the person and photo number from the first pixel."""

    def encode_photo(self, photo):
        person, number, _ = (round(int(value) / 10) for value in photo[0, 0])
        if person == 9:
            raise PhotoError("No clear face found")
        return embedding(person, number), FACE


def photos(*people_and_numbers):
    files = []
    for person, number in people_and_numbers:
        image = np.full((8, 8, 3), (person * 10, number * 10, 0), np.uint8)
        data = cv2.imencode(".png", image)[1].tobytes()
        files.append(("photos", (f"{person}-{number}.png", data, "image/png")))
    return files


@pytest.fixture
def api(client, monkeypatch):
    monkeypatch.setattr(employees, "load_face_encoder", FakeEncoder)
    client.headers.update(ORIGIN)
    return client


def add(api, id="EMP-1", name="Asha", files=None):
    files = files or photos((1, 0), (1, 1), (1, 2))
    return api.post("/employees", data={"id": id, "name": name}, files=files)


def test_employee_can_be_added_listed_and_deleted(api):
    response = add(api, name="  Asha   Rao ")
    assert response.status_code == 201
    assert response.json() == {"photosAdded": 3, "rejected": [], "similarTo": None}

    [employee] = api.get("/employees").json()
    assert (employee["id"], employee["name"], employee["photoCount"]) == ("EMP-1", "Asha Rao", 3)
    assert api.get("/employees/EMP-1/photo").headers["content-type"] == "image/jpeg"

    asha = storage.load_faces()[0]
    storage.mark_attendance(asha, 0.8, "Office", save=True)
    assert api.delete("/employees/EMP-1").status_code == 204
    assert api.get("/employees").json() == []
    assert storage.load_faces() == []
    assert storage.get_attendance(storage.now_text()[:10]) == []
    assert api.delete("/employees/EMP-1").status_code == 404


def test_bad_photos_are_explained(api):
    files = photos((1, 0), (1, 1), (1, 2), (1, 2), (9, 0), (2, 0))
    files.append(("photos", ("notes.txt", b"hello", "text/plain")))
    reasons = {item["fileName"]: item["reason"] for item in add(api, files=files).json()["rejected"]}
    assert reasons == {
        "1-2.png": "Nearly the same as another photo",
        "9-0.png": "No clear face found",
        "2-0.png": "Does not match the other photos",
        "notes.txt": "Not a readable picture. Use JPG or PNG",
    }


def test_too_few_good_photos_saves_nothing(api):
    response = add(api, files=photos((1, 0), (1, 1), (9, 0)))
    assert response.status_code == 422
    assert "only 2" in response.json()["detail"]["message"]
    assert api.get("/employees").json() == []


@pytest.mark.parametrize(("id", "name"), [("../x", "Asha"), ("EMP 1", "Asha"), ("EMP-1", "  ")])
def test_invalid_details_are_rejected(api, id, name):
    assert add(api, id=id, name=name).status_code == 422


def test_id_is_unique_whatever_its_case(api):
    add(api)
    assert add(api, id="emp-1", name="Other").status_code == 409


def test_more_photos_must_show_the_same_person(api):
    add(api)
    response = api.post("/employees/EMP-1/photos", files=photos((1, 3), (2, 0)))
    assert response.json()["photosAdded"] == 1
    assert response.json()["rejected"][0]["reason"] == "Does not look like this employee"
    assert api.get("/employees").json()[0]["photoCount"] == 4
    assert api.post("/employees/NOBODY/photos", files=photos((1, 3))).status_code == 404


def test_warns_when_two_employees_look_alike(api):
    add(api)
    assert add(api, id="EMP-2", name="Twin").json()["similarTo"] == "Asha"


def test_other_websites_cannot_change_data(api):
    add(api)
    for headers in ({"origin": "https://example.com"}, {"origin": ""}):
        assert api.delete("/employees/EMP-1", headers=headers).status_code == 403
    assert len(api.get("/employees").json()) == 1


def test_attendance_keeps_the_first_mark_of_the_day(api):
    add(api)
    asha = storage.load_faces()[0]
    today = storage.now_text()[:10]
    assert api.get(f"/attendance?day={today}").json()[0]["status"] == "notMarked"

    test_mark = storage.mark_attendance(asha, 0.7, "clip.mp4", save=False)
    assert test_mark["sourceLabel"] == "clip.mp4"
    assert api.get(f"/attendance?day={today}").json()[0]["status"] == "notMarked"

    storage.mark_attendance(asha, 0.8, "Office", save=True)
    second = storage.mark_attendance(asha, 0.9, "Gate", save=True)
    assert (second["confidence"], second["sourceLabel"]) == (0.8, "Office")
    assert api.get(f"/attendance?day={today}").json()[0]["status"] == "present"
    assert api.get("/attendance?day=today").status_code == 422


def test_history_counts_only_past_days(api):
    add(api)
    with storage.connect() as db:
        db.execute("UPDATE employees SET created_at = '2026-01-01T09:00:00+05:30'")
        db.execute(
            "INSERT INTO attendance VALUES"
            " ('EMP-1', '2026-01-02', '2026-01-02T09:00:00+05:30', 0.8, 'Office')"
        )
    storage.mark_attendance(Employee("EMP-1", "Asha", np.zeros((1, 128))), 0.8, "Office", save=True)
    history = api.get("/attendance/history").json()
    assert history == [{"day": "2026-01-02", "present": 1, "total": 1}]
    assert api.get("/attendance?day=2026-01-03").json()[0]["status"] == "absent"
    assert api.get("/attendance?day=2025-12-31").json() == []
