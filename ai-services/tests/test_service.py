import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from app import config, main
from app.detectors.motion import MotionGate
from app.sources.rtsp import is_rtsp_url

ORIGIN = {"origin": "http://localhost:5173"}
PATH = "/ws/human-detection"
BROWSER = {"type": "start", "source": {"type": "browser"}}


class FakeDetector:
    def detect(self, frame):
        return [((10, 10, 50, 90), 0.9)]


@pytest.fixture
def client(monkeypatch, tmp_path):
    model = tmp_path / "model.onnx"
    model.touch()
    monkeypatch.setattr(main, "PERSON_MODEL", model)
    monkeypatch.setattr(main, "load_person_detector", FakeDetector)
    monkeypatch.setattr(config, "AI_FPS", 50)
    with TestClient(main.app) as test_client:
        yield test_client


def jpeg() -> bytes:
    return cv2.imencode(".jpg", np.zeros((90, 160, 3), np.uint8))[1].tobytes()


def test_browser_session_returns_a_result_for_each_frame(client):
    with client.websocket_connect(PATH, headers=ORIGIN) as socket:
        socket.send_json(BROWSER)
        assert socket.receive_json()["type"] == "ready"
        for _ in range(3):
            socket.send_bytes(jpeg())
            result = socket.receive_json()
        assert result["peopleInFrame"] == 1
        assert result["totalPeople"] == 1
        assert result["confidence"] == 0.9
        assert (result["frameWidth"], result["frameHeight"]) == (160, 90)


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


def test_missing_model_is_explained(client, monkeypatch, tmp_path):
    monkeypatch.setattr(main, "PERSON_MODEL", tmp_path / "missing.onnx")
    with client.websocket_connect(PATH, headers=ORIGIN) as socket:
        assert "download_models" in socket.receive_json()["message"]
    assert client.get("/health").json()["projects"]["human-detection"] is False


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
