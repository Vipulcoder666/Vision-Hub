# VisionHub

Run computer vision projects on your own computer, with a webcam, a video file or a CCTV camera on your network. No cloud account and no GPU needed.

| Project | Purpose | Status |
| --- | --- | --- |
| Human Detection | Detect and count people | Live |
| Attendance System | Mark employee attendance from CCTV | Demo data |
| Fire & Smoke Detection | Raise alerts for visible fire and smoke | Demo data |
| Safety Cap Detection | Check whether people are wearing helmets | Demo data |
| ONVIF Camera Discovery | Find ONVIF cameras on the local network | Demo data |

Projects marked "Demo data" have a complete interface, but their models are not connected yet.

## Requirements

- Node.js 22.13 or later
- Python 3.11 or later

## Getting started

Open two terminals in the project folder.

**1. Detection service**

Windows (PowerShell):

```powershell
cd ai-services
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python scripts\download_models.py
.venv\Scripts\python -m app
```

Linux or macOS:

```bash
cd ai-services
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python scripts/download_models.py
.venv/bin/python -m app
```

**2. Web app**

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. The top bar shows "AI service online" when both parts are running.

## Using a CCTV camera

1. Connect the computer to the same network as the camera.
2. Open a project, choose **CCTV / IP camera** and enter its RTSP address, for example `rtsp://user:password@192.168.1.20:554/stream1`. The exact path is in the camera's manual.
3. Use the camera's sub stream if it has one. It needs much less CPU.

If the password contains characters such as `@` or `#`, write them URL-encoded (`%40`, `%23`).

## CPU use

One session runs at a time, at 3 frames per second, and the model is skipped while the picture is still. To change this, set these environment variables before starting the service:

| Variable | Default | Effect |
| --- | --- | --- |
| `VISIONHUB_AI_FPS` | `3` | Detections per second. Lower uses less CPU |
| `VISIONHUB_AI_THREADS` | `2` | CPU threads used by the model |
| `VISIONHUB_STREAM_FPS` | `8` | CCTV pictures per second shown in the browser |

## Privacy

Video is processed on your computer and is not saved. The service accepts connections only from the same computer. It has no login, so do not expose it to a network or the internet.

## How it works

```
Webcam or video file:  browser  -- frames -->  service  -- results -->  browser
CCTV:                  camera   -- RTSP  -->  service  -- pictures and results -->  browser
```

| Folder | Contents |
| --- | --- |
| `client/` | React app. `src/services/` is the only code that provides data to pages |
| `ai-services/` | FastAPI service that runs the models with ONNX Runtime |

## Tests

```bash
cd client
npm run lint
npm test
```

For the service, install `requirements-dev.txt` instead of `requirements.txt`, then run `python -m pytest` with the same virtual environment from `ai-services/`.
