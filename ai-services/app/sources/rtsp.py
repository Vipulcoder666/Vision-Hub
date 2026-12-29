"""Reads an RTSP camera on a background thread and keeps only the newest frame.

PyAV is used instead of cv2.VideoCapture, which opens only one camera at a time.
"""

import threading
import time
from urllib.parse import urlsplit

import av
import cv2
import numpy as np

OPEN_TIMEOUT_SECONDS = 10
READ_TIMEOUT_SECONDS = 8
RECONNECT_SECONDS = 3
MAX_BROKEN_PACKETS = 50
# TCP avoids the grey smearing that UDP packet loss causes.
STREAM_OPTIONS = {"rtsp_transport": "tcp"}

# FFmpeg messages can contain the camera address with its password.
av.logging.set_level(av.logging.PANIC)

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

    def __init__(
        self, url: str, frames_per_second: float, max_width: int, decode_threads: int = 0
    ) -> None:
        """`decode_threads` 0 lets FFmpeg decide."""
        self._url = url
        self._decode_threads = decode_threads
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
            try:
                with av.open(
                    self._url,
                    options=STREAM_OPTIONS,
                    timeout=(OPEN_TIMEOUT_SECONDS, READ_TIMEOUT_SECONDS),
                ) as container:
                    self._read(container)
            except (av.FFmpegError, OSError, IndexError, ValueError):
                pass  # Not reachable, wrong login, no video, or the connection was lost.

            if self._frame_id == 0:
                # Never worked: probably a wrong address or password, so do not keep trying.
                self.status = "failed"
                return
            self.status = "reconnecting"
            self._stopping.wait(RECONNECT_SECONDS)

    def _read(self, container: av.container.InputContainer) -> None:
        stream = container.streams.video[0]
        stream.thread_count = self._decode_threads
        broken_packets = 0
        next_frame_at = 0.0

        for packet in container.demux(stream):
            if self._stopping.is_set():
                return
            try:
                frames = packet.decode()
            except av.FFmpegError:
                broken_packets += 1
                if broken_packets > MAX_BROKEN_PACKETS:
                    return
                continue

            # Every frame is decoded to stay live, but only the needed ones are converted.
            now = time.monotonic()
            if not frames or now < next_frame_at:
                continue
            broken_packets = 0
            next_frame_at = now + self._interval
            picture = self._convert(frames[-1])
            with self._lock:
                self._frame = picture
                self._frame_id += 1
            self.status = "live"

    def _convert(self, frame: av.VideoFrame) -> np.ndarray:
        width, height = frame.width, frame.height
        if (width, height) in SQUEEZED_SIZES:
            width = height * 16 // 9
        if width > self._max_width:
            width, height = self._max_width, round(height * self._max_width / width)
        return frame.to_ndarray(format="bgr24", width=width, height=height, interpolation="AREA")
