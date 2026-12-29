import cv2
import numpy as np
import pytest
from starlette.websockets import WebSocketDisconnect

from app import config, storage
from app.detectors.motion import MotionGate
from app.sources.rtsp import is_rtsp_url

ORIGIN = {"origin": "http://localhost:5173"}
HOST = "ws://localhost"
PATH = f"{HOST}/ws/human-detection"
BROWSER = {"type": "start", "source": {"type": "browser", "label": "Webcam"}}


def jpeg() -> bytes:
    return cv2.imencode(".jpg", np.zeros((90, 160, 3), np.uint8))[1].tobytes()


def test_browser_session_returns_a_result_for_each_frame(client):
    with client.websocket_connect(PATH, headers=ORIGIN) as socket:
        socket.send_json(BROWSER)
        ready = socket.receive_json()
        assert (ready["type"], ready["frameWidth"]) == ("ready", 640)
        for _ in range(3):
            socket.send_bytes(jpeg())
            result = socket.receive_json()
        assert result["peopleInFrame"] == 1
        assert result["totalPeople"] == 1
        assert result["confidence"] == 0.9
        assert result["boxes"][0]["kind"] == "person"
        assert (result["frameWidth"], result["frameHeight"]) == (160, 90)

    [saved] = client.get("/sessions/human-detection").json()
    assert saved["id"] == result["sessionId"]
    assert (saved["sourceLabel"], saved["totalPeople"]) == ("Webcam", 1)
    overview = client.get("/overview").json()
    assert (overview["activeSessions"], overview["totalDetections"]) == (0, 1)
    assert overview["activity"][0]["message"] == "1 person counted on Webcam"


def test_session_without_frames_is_not_saved(client):
    with client.websocket_connect(PATH, headers=ORIGIN) as socket:
        socket.send_json(BROWSER)
        socket.receive_json()
    assert storage.list_sessions() == []


@pytest.mark.parametrize("headers", [{}, {"origin": "https://example.com"}])
def test_other_websites_cannot_connect(client, headers):
    with pytest.raises(WebSocketDisconnect), client.websocket_connect(PATH, headers=headers):
        pass


@pytest.mark.parametrize(
    "message",
    [
        {"type": "start"},
        [],
        {"type": "start", "source": {"type": "cctv", "url": "http://192.168.1.2"}},
        {"type": "start", "source": {"type": "cctv", "url": "file:///etc/passwd"}},
        {"type": "start", "source": {"type": "cctv"}},
    ],
)
def test_invalid_start_is_rejected(client, message):
    with client.websocket_connect(PATH, headers=ORIGIN) as socket:
        socket.send_json(message)
        assert socket.receive_json()["type"] == "error"


def test_unreadable_frame_ends_the_session(client):
    with client.websocket_connect(PATH, headers=ORIGIN) as socket:
        socket.send_json(BROWSER)
        socket.receive_json()
        socket.send_bytes(b"not a picture")
        assert socket.receive_json()["type"] == "error"


def test_second_session_waits_until_the_first_ends(client):
    with client.websocket_connect(PATH, headers=ORIGIN) as first:
        first.send_json(BROWSER)
        first.receive_json()
        with client.websocket_connect(PATH, headers=ORIGIN) as second:
            assert "already running" in second.receive_json()["message"]
    with client.websocket_connect(PATH, headers=ORIGIN) as third:
        third.send_json(BROWSER)
        assert third.receive_json()["type"] == "ready"


def test_unknown_project_is_rejected(client):
    with (
        pytest.raises(WebSocketDisconnect),
        client.websocket_connect(f"{HOST}/ws/unknown", headers=ORIGIN),
    ):
        pass


def test_missing_model_is_explained(client, monkeypatch, tmp_path):
    monkeypatch.setattr(config, "MODELS_DIR", tmp_path / "empty")
    with client.websocket_connect(PATH, headers=ORIGIN) as socket:
        assert "yolo11s_rect.onnx" in socket.receive_json()["message"]
    assert client.get("/health").json()["projects"]["human-detection"] is False


def test_attendance_needs_employees(client):
    with client.websocket_connect(f"{HOST}/ws/attendance", headers=ORIGIN) as socket:
        socket.send_json(BROWSER)
        assert "Add your employees" in socket.receive_json()["message"]


def test_other_host_names_are_rejected(client):
    assert client.get("/health", headers={"host": "attacker.example"}).status_code == 400


@pytest.mark.parametrize(
    ("url", "expected"),
    [
        ("rtsp://user:pass@192.168.1.5:554/stream1", True),
        ("rtsps://camera.local/live", True),
        ("rtsp://", False),
        ("C:/video.mp4", False),
        (0, False),
        (None, False),
    ],
)
def test_rtsp_url_check(url, expected):
    assert is_rtsp_url(url) is expected


def test_motion_gate_rests_on_a_still_picture():
    gate = MotionGate()
    still, changed = np.zeros((90, 160, 3), np.uint8), np.full((90, 160, 3), 200, np.uint8)
    assert gate.should_run(still, 0)
    assert gate.should_run(still, 10)  # periodic refresh
    assert not gate.should_run(still, 11)
    assert gate.should_run(changed, 11.3)


def test_live_view_accepts_only_cameras(client):
    with client.websocket_connect(f"{HOST}/ws/live", headers=ORIGIN) as socket:
        socket.send_json(BROWSER)
        assert socket.receive_json()["type"] == "error"
    with (
        pytest.raises(WebSocketDisconnect),
        client.websocket_connect(f"{HOST}/ws/live", headers={"origin": "https://example.com"}),
    ):
        pass
