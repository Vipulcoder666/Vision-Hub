"""HTTP and WebSocket entry points of the VisionHub AI service."""

import asyncio
import logging
from functools import lru_cache

import cv2
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from starlette.websockets import WebSocketState

from app import config
from app.detectors.human_detection import HumanDetectionSession
from app.detectors.person import PersonDetector
from app.stream import SessionError, run_session

logger = logging.getLogger("visionhub")

# Frames are small. More threads would only add load.
cv2.setNumThreads(1)

PERSON_MODEL = config.MODELS_DIR / "yolo11s_rect.onnx"

app = FastAPI(title="VisionHub AI service")
app.add_middleware(CORSMiddleware, allow_origins=config.ALLOWED_ORIGINS, allow_methods=["GET"])

# One session at a time keeps the CPU usable for everything else.
active_session = asyncio.Lock()


@lru_cache(maxsize=1)
def load_person_detector() -> PersonDetector:
    return PersonDetector(PERSON_MODEL, config.AI_THREADS)


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "projects": {"human-detection": PERSON_MODEL.exists()}}


@app.websocket("/ws/human-detection")
async def human_detection(websocket: WebSocket) -> None:
    if websocket.headers.get("origin") not in config.ALLOWED_ORIGINS:
        await websocket.close(code=1008)
        return

    await websocket.accept()
    try:
        if active_session.locked():
            raise SessionError("Another detection session is already running. Stop it first.")
        async with active_session:
            if not PERSON_MODEL.exists():
                raise SessionError(
                    "The model file is missing. Run: python scripts/download_models.py"
                )
            detector = await asyncio.to_thread(load_person_detector)
            await run_session(websocket, HumanDetectionSession(detector))
    except WebSocketDisconnect:
        pass
    except SessionError as error:
        await _fail(websocket, str(error))
    except Exception:
        logger.exception("Detection session failed")
        await _fail(websocket, "Something went wrong in the detection service.")


async def _fail(websocket: WebSocket, message: str) -> None:
    if websocket.client_state != WebSocketState.CONNECTED:
        return
    try:
        await websocket.send_json({"type": "error", "message": message})
        await websocket.close()
    except (WebSocketDisconnect, RuntimeError):
        pass  # The page closed first.
