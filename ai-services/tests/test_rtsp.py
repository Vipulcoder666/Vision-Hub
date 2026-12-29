import time

import av
import numpy as np
import pytest

from app.sources.rtsp import RtspCamera


def write_video(path, width, height):
    with av.open(str(path), "w") as container:
        stream = container.add_stream("mpeg4", rate=10)
        stream.width, stream.height, stream.pix_fmt = width, height, "yuv420p"
        picture = np.zeros((height, width, 3), np.uint8)
        picture[:, :, 0] = 220  # blue, in OpenCV's BGR order
        for _ in range(5):
            for packet in stream.encode(av.VideoFrame.from_ndarray(picture, format="bgr24")):
                container.mux(packet)
        for packet in stream.encode():
            container.mux(packet)


def read_first_frame(url, max_width):
    """A video file stands in for a camera here."""
    camera = RtspCamera(str(url), 1000, max_width)
    camera.start()
    deadline = time.monotonic() + 5
    while camera.latest()[1] is None and camera.status != "failed" and time.monotonic() < deadline:
        time.sleep(0.01)
    camera.stop()
    return camera.status, camera.latest()[1]


@pytest.mark.parametrize(
    ("size", "max_width", "expected"),
    [((1280, 720), 480, (270, 480)), ((640, 360), 1280, (360, 640)), ((704, 576), 1280, (576, 1024))],
)
def test_frames_are_resized(tmp_path, size, max_width, expected):
    write_video(tmp_path / "camera.mp4", *size)
    _, frame = read_first_frame(tmp_path / "camera.mp4", max_width)
    assert frame.shape[:2] == expected
    blue, green, red = frame[100, 100]
    assert blue > 180 and green < 60 and red < 60


def test_camera_that_never_worked_is_reported(tmp_path):
    assert read_first_frame(tmp_path / "missing.mp4", 480) == ("failed", None)
