"""Settings, read from environment variables. The defaults suit a laptop without a GPU."""

import os
from pathlib import Path

MODELS_DIR = Path(__file__).resolve().parent.parent / "models"

# The service has no login, so by default only this computer can reach it.
HOST = os.getenv("VISIONHUB_HOST", "127.0.0.1")
PORT = int(os.getenv("VISIONHUB_PORT", "8000"))

# Browsers let any website open a WebSocket to localhost, so only these pages are accepted.
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "VISIONHUB_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
    ).split(",")
    if origin.strip()
]

# These two decide most of the CPU load.
AI_FPS = float(os.getenv("VISIONHUB_AI_FPS", "3"))
AI_THREADS = int(os.getenv("VISIONHUB_AI_THREADS", "2"))

# CCTV pictures sent to the browser.
STREAM_FPS = float(os.getenv("VISIONHUB_STREAM_FPS", "8"))
STREAM_WIDTH = int(os.getenv("VISIONHUB_STREAM_WIDTH", "800"))

MAX_FRAME_BYTES = 2 * 1024 * 1024
