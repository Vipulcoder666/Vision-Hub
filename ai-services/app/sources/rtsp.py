"""Reads an RTSP camera on a background thread and keeps only the newest frame."""

import os
import threading
import time
from urllib.parse import urlsplit

# Read by OpenCV when a stream opens. TCP avoids the grey smearing that UDP packet loss causes.
os.environ.setdefault(
    "OPENCV_FFMPEG_CAPTURE_OPTIONS", "rtsp_transport;tcp|stimeout;5000000|timeout;5000000"
)

import cv2  # noqa: E402
import numpy as np  # noqa: E402

OPEN_TIMEOUT_MS = 8_000
READ_TIMEOUT_MS = 8_000
RECONNECT_SECONDS = 3
MAX_FAILED_READS = 50

# 16:9 cameras often squeeze their sub stream into these sizes, which distorts people.
SQUEEZED_SIZES = {(704, 576), (704, 480), (352, 288), (352, 240)}


def is_rtsp_url(url: object) -> bool:
    if not isinstance(url, str) or len(url) > 2048:
        return False
    try:
        parts = urlsplit(url)
        return parts.scheme in ("rtsp", "rtsps") and bool(parts.hostname)
    except ValueError:
        return False


def limit_width(frame: np.ndarray, max_width: int) -> np.ndarray:
    height, width = frame.shape[:2]
    if width <= max_width:
        return frame
    size = (max_width, round(height * max_width / width))
    return cv2.resize(frame, size, interpolation=cv2.INTER_AREA)


class RtspCamera:
    """`status` is "connecting", "live", "reconnecting" or "failed"."""

    def __init__(self, url: str, frames_per_second: float, max_width: int) -> None:
        self._url = url
        self._interval = 1 / frames_per_second
        self._max_width = max_width
        self._stopping = threading.Event()
        self._lock = threading.Lock()
        self._frame: np.ndarray | None = None
        self._frame_id = 0
        self.status = "connecting"
        self._thread = threading.Thread(target=self._run, daemon=True)

    def start(self) -> None:
        self._thread.start()

    def stop(self) -> None:
        """Returns at once. The thread closes the camera when its current read finishes."""
        self._stopping.set()

    def latest(self) -> tuple[int, np.ndarray | None]:
        with self._lock:
            return self._frame_id, self._frame

    def _run(self) -> None:
        while not self._stopping.is_set():
            capture = cv2.VideoCapture(
                self._url,
                cv2.CAP_FFMPEG,
                [
                    cv2.CAP_PROP_OPEN_TIMEOUT_MSEC,
                    OPEN_TIMEOUT_MS,
                    cv2.CAP_PROP_READ_TIMEOUT_MSEC,
                    READ_TIMEOUT_MS,
                ],
            )
            try:
                if capture.isOpened():
                    self._read(capture)
                elif self._frame_id == 0:
                    # Never worked: probably a wrong address or password, so do not keep trying.
                    self.status = "failed"
                    return
            finally:
                capture.release()

            self.status = "reconnecting"
            self._stopping.wait(RECONNECT_SECONDS)

    def _read(self, capture: cv2.VideoCapture) -> None:
        failed_reads = 0
        next_frame_at = 0.0

        while not self._stopping.is_set() and failed_reads < MAX_FAILED_READS:
            # Every frame is grabbed to stay live, but only the needed ones are converted.
            if not capture.grab():
                failed_reads += 1
                self._stopping.wait(0.05)
                continue
            now = time.monotonic()
            if now < next_frame_at:
                continue

            ok, frame = capture.retrieve()
            if not ok or frame is None:
                failed_reads += 1
                continue

            failed_reads = 0
            next_frame_at = now + self._interval
            frame = self._resize(frame)
            with self._lock:
                self._frame = frame
                self._frame_id += 1
            self.status = "live"

    def _resize(self, frame: np.ndarray) -> np.ndarray:
        height, width = frame.shape[:2]
        if (width, height) in SQUEEZED_SIZES:
            frame = cv2.resize(frame, (height * 16 // 9, height))
        return limit_width(frame, self._max_width)
