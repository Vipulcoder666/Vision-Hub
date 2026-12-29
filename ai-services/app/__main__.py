"""Starts the service: python -m app"""

import sys

import uvicorn

from app import config


def lower_priority() -> None:
    """Lets other programs go first, so the computer stays responsive during detection."""
    if sys.platform == "win32":
        import ctypes

        below_normal = 0x00004000
        kernel32 = ctypes.windll.kernel32
        kernel32.GetCurrentProcess.restype = ctypes.c_void_p
        kernel32.SetPriorityClass(ctypes.c_void_p(kernel32.GetCurrentProcess()), below_normal)
    else:
        import os

        os.nice(5)


if __name__ == "__main__":
    lower_priority()
    uvicorn.run(
        "app.main:app", host=config.HOST, port=config.PORT, ws_max_size=config.MAX_FRAME_BYTES
    )
