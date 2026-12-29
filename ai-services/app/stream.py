"""Runs one detection session over a WebSocket.

The page first sends {"type": "start", "source": {"type": ..., "label": ...}}.
- Source "browser" (webcam or video file): the page sends JPEG frames and gets one result for each.
- Source "cctv": this service reads the camera and sends JPEG frames and results to the page.
"""

import asyncio
import time
from collections.abc import Callable, Coroutine

import cv2
import numpy as np
from fastapi import WebSocket, WebSocketDisconnect

from app import config, storage
from app.detectors.session import DetectionSession, SessionError, Source
from app.sources.rtsp import RtspCamera, is_rtsp_url, limit_width

START_TIMEOUT_SECONDS = 10
JPEG_QUALITY = 70
MAX_LABEL_LENGTH = 120


async def run_session(
    websocket: WebSocket, project: str, create_session: Callable[[Source], DetectionSession]
) -> None:
    request = await _receive_source(websocket)
    is_camera = request.get("type") == "cctv" and is_rtsp_url(request.get("url"))
    if not is_camera and request.get("type") != "browser":
        raise SessionError("That video source is not valid.")

    label = str(request.get("label") or "Unnamed source")[:MAX_LABEL_LENGTH]
    source = Source(label, is_recording=not is_camera and request.get("isRecording") is True)
    detection = await asyncio.to_thread(create_session, source)
    started_at, started = storage.now_text(), time.monotonic()
    try:
        if is_camera:
            await _process_camera(websocket, detection, request["url"])
        else:
            await websocket.send_json(
                {
                    "type": "ready",
                    "intervalMs": round(1000 / config.AI_FPS),
                    "frameWidth": detection.frame_width,
                }
            )
            await _process_browser_frames(websocket, detection)
    finally:
        if detection.has_frames:
            storage.save_session(
                detection.id,
                project,
                source.label,
                started_at,
                round(time.monotonic() - started),
                detection.summary(),
            )


async def run_live_view(websocket: WebSocket) -> None:
    """Shows a camera without detection. `isSmall` is for a grid of several cameras."""
    request = await _receive_source(websocket)
    if request.get("type") != "cctv" or not is_rtsp_url(request.get("url")):
        raise SessionError("That video source is not valid.")
    if request.get("isSmall") is True:
        width, frames_per_second = config.GRID_WIDTH, config.GRID_FPS
    else:
        width, frames_per_second = config.SINGLE_VIEW_WIDTH, config.STREAM_FPS
    camera = RtspCamera(request["url"], frames_per_second, width, decode_threads=1)
    await _run_camera(camera, _send_camera_frames(websocket, camera, width), websocket=websocket)


async def _receive_source(websocket: WebSocket) -> dict:
    try:
        message = await asyncio.wait_for(websocket.receive_json(), START_TIMEOUT_SECONDS)
        source = message["source"] if message["type"] == "start" else None
    except (TimeoutError, KeyError, TypeError, ValueError):
        source = None
    if not isinstance(source, dict):
        raise SessionError("The session did not start correctly.")
    return source


async def _process_browser_frames(websocket: WebSocket, detection: DetectionSession) -> None:
    while True:
        data = await _receive_frame(websocket)
        started_at = time.monotonic()
        frame = await asyncio.to_thread(cv2.imdecode, np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
        if frame is None:
            raise SessionError("A video frame could not be read.")
        await websocket.send_json(await asyncio.to_thread(detection.process, frame))
        # Holds the page to AI_FPS even if it sends faster.
        await asyncio.sleep(max(0, started_at + 0.8 / config.AI_FPS - time.monotonic()))


async def _receive_frame(websocket: WebSocket) -> bytes:
    message = await websocket.receive()
    if message["type"] == "websocket.disconnect":
        raise WebSocketDisconnect(message.get("code", 1000))
    data = message.get("bytes")
    if not data or len(data) > config.MAX_FRAME_BYTES:
        raise SessionError("A video frame could not be read.")
    return data


async def _process_camera(websocket: WebSocket, detection: DetectionSession, url: str) -> None:
    camera = RtspCamera(url, config.STREAM_FPS, max(config.STREAM_WIDTH, detection.frame_width))
    await _run_camera(
        camera,
        _send_camera_frames(websocket, camera, config.STREAM_WIDTH),
        _send_camera_results(websocket, camera, detection),
        websocket=websocket,
    )


async def _run_camera(
    camera: RtspCamera, *senders: Coroutine[None, None, None], websocket: WebSocket
) -> None:
    """Runs until the page disconnects or a sender fails, then closes the camera."""
    camera.start()
    tasks = [asyncio.create_task(job) for job in (*senders, _wait_for_disconnect(websocket))]
    try:
        done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        for task in done:
            task.result()
    finally:
        camera.stop()
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)


async def _send_camera_frames(websocket: WebSocket, camera: RtspCamera, width: int) -> None:
    last_id, last_status = 0, None
    while True:
        status = camera.status
        if status == "failed":
            raise SessionError(
                "Could not connect to the camera. Check the address, user name and password, "
                "and that this computer is on the same network."
            )
        if status != last_status:
            last_status = status
            await websocket.send_json({"type": "status", "status": status})

        frame_id, frame = camera.latest()
        if frame_id == last_id:
            await asyncio.sleep(0.02)
            continue
        last_id = frame_id
        await websocket.send_bytes(await asyncio.to_thread(_to_preview, frame, width))


def _to_preview(frame: np.ndarray, width: int) -> bytes:
    small = limit_width(frame, width)
    return cv2.imencode(".jpg", small, [cv2.IMWRITE_JPEG_QUALITY, JPEG_QUALITY])[1].tobytes()


async def _send_camera_results(
    websocket: WebSocket, camera: RtspCamera, detection: DetectionSession
) -> None:
    last_id = 0
    while True:
        started_at = time.monotonic()
        frame_id, frame = camera.latest()
        if frame_id != last_id:
            last_id = frame_id
            await websocket.send_json(await asyncio.to_thread(detection.process, frame))
        await asyncio.sleep(max(0.02, started_at + 1 / config.AI_FPS - time.monotonic()))


async def _wait_for_disconnect(websocket: WebSocket) -> None:
    while (await websocket.receive())["type"] != "websocket.disconnect":
        pass
