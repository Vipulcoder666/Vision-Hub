"""HTTP and WebSocket entry points of the VisionHub AI service."""

import asyncio
import logging
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

import cv2
from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.websockets import WebSocketState

from app import cameras, config, employees, history, storage
from app.detectors.session import SessionError
from app.projects import PROJECTS
from app.stream import run_live_view, run_session

logger = logging.getLogger("visionhub")

# Frames are small. More threads would only add load.
cv2.setNumThreads(1)

# One session at a time keeps the CPU usable for everything else.
active_session = asyncio.Lock()
live_views = asyncio.Semaphore(config.MAX_LIVE_VIEWS)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    storage.initialise()
    yield


app = FastAPI(title="VisionHub AI service", lifespan=lifespan)
app.include_router(cameras.router)
app.include_router(employees.router)
app.include_router(history.router)


@app.middleware("http")
async def block_changes_from_other_websites(request: Request, call_next):
    """CORS hides responses from other websites, but would not stop them from changing data."""
    is_change = request.method not in ("GET", "HEAD", "OPTIONS")
    if is_change and request.headers.get("origin") not in config.ALLOWED_ORIGINS:
        return JSONResponse({"detail": "Origin not allowed"}, status_code=403)
    return await call_next(request)


app.add_middleware(
    CORSMiddleware, allow_origins=config.ALLOWED_ORIGINS, allow_methods=["GET", "POST", "DELETE"]
)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=config.ALLOWED_HOSTS)


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "projects": {slug: not project.missing_models() for slug, project in PROJECTS.items()},
    }


@app.get("/overview")
def overview() -> dict:
    return {
        "activeSessions": int(active_session.locked()),
        "totalDetections": storage.count_detections(),
        "activity": history.recent_activity(),
    }


@app.websocket("/ws/live")
async def live_view(websocket: WebSocket) -> None:
    async def run() -> None:
        if live_views.locked():
            raise SessionError("Too many cameras are open. Close some and try again.")
        async with live_views:
            await run_live_view(websocket)

    await _serve(websocket, run)


@app.websocket("/ws/{slug}")
async def detect(websocket: WebSocket, slug: str) -> None:
    async def run() -> None:
        if active_session.locked():
            raise SessionError("Another detection session is already running. Stop it first.")
        async with active_session:
            PROJECTS[slug].check_models()
            await run_session(websocket, slug, PROJECTS[slug].create_session)

    if slug in PROJECTS:
        await _serve(websocket, run)
    else:
        await websocket.close(code=1008)


async def _serve(websocket: WebSocket, run: Callable[[], Awaitable[None]]) -> None:
    """Accepts our own pages only, and turns every failure into a message for the page."""
    if websocket.headers.get("origin") not in config.ALLOWED_ORIGINS:
        await websocket.close(code=1008)
        return

    await websocket.accept()
    try:
        await run()
    except WebSocketDisconnect:
        pass
    except SessionError as error:
        await _fail(websocket, str(error))
    except Exception:
        logger.exception("Session failed")
        await _fail(websocket, "Something went wrong in the AI service.")


async def _fail(websocket: WebSocket, message: str) -> None:
    if websocket.client_state != WebSocketState.CONNECTED:
        return
    try:
        await websocket.send_json({"type": "error", "message": message})
        await websocket.close()
    except (WebSocketDisconnect, RuntimeError):
        pass  # The page closed first.
