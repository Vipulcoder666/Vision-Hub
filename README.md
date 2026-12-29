# VisionHub

A personal project that brings my computer vision work together in one web app. It combines real-time detection in Python with a React interface, and runs on an ordinary laptop: no cloud account and no GPU needed.

Every project works with a webcam, a video file or a CCTV camera on your network. VisionHub is made for learning and personal use. It is not a commercial product or a certified safety system.

| Project | Purpose | Status |
| --- | --- | --- |
| Human Detection | Detect and count people | Live |
| Attendance System | Mark employee attendance from CCTV | Live |
| ONVIF Camera Discovery | Find RTSP addresses and watch cameras live | Live |
| Fire & Smoke Detection | Raise alerts for visible fire and smoke | Live |
| Safety Cap Detection | Check whether people are wearing helmets | Live |

**Coming next:** Restricted Zone Alert, Product Counter and Number Plate Recognition. I am working on these, and they will go live soon.

## What it covers

- **Object detection:** YOLO models exported to ONNX, with class-aware filtering of overlapping boxes.
- **Tracking and counting:** people are followed between frames, so each one is counted once while in view.
- **Face recognition:** faces are compared with enrolled photos, and a name is accepted only after several matching frames.
- **Fewer false alarms:** fire and smoke must appear in consecutive frames before an alert is raised.
- **Low CPU use:** the models are skipped while the picture is still, and old frames are dropped instead of queued.
- **Cameras:** ONVIF discovery, RTSP streaming, automatic reconnection and a live grid of up to 9 cameras.
- **Full stack:** results stream to the browser over WebSockets, with a REST API and a local database.

## Built with

| Part | Technology |
| --- | --- |
| Web app | React, Vite, Tailwind CSS, React Router, Recharts |
| Service | Python, FastAPI, WebSockets, SQLite |
| Computer vision | ONNX Runtime, OpenCV, PyAV, YOLO, YuNet (face detection), SFace (face recognition) |
| Tests | pytest, Vitest, ESLint |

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

## Models

`download_models.py` gets the models for Human Detection and Attendance. The fire and helmet models are not included. To use those two projects, train or find a YOLO model with these classes and convert it (this needs `pip install ultralytics`):

| Project | Classes | Command, from `ai-services/` |
| --- | --- | --- |
| Fire & Smoke Detection | `fire`, `smoke` | `python scripts/export_model.py model.pt fire_smoke` |
| Safety Cap Detection | `helmet`, `non helmet` | `python scripts/export_model.py model.pt safety_cap` |

## Attendance

1. Open **Attendance System**, then **Manage employees**.
2. Add each person's name, ID and at least 3 clear, different photos: facing the camera, then turned slightly left and right. Photos that cannot be used are listed with the reason.
3. Go back, choose a camera and start attendance. A person is marked once a day, after the camera has recognised them in several frames.

Faces need to be at least 24 pixels wide in the camera picture, and more than 40 for reliable results. For this project use the camera's main stream if faces are far away. A recorded video tests recognition without saving attendance.

## Finding cameras with ONVIF

1. Connect the computer to the same network as the cameras.
2. Open **ONVIF Camera Discovery**, enter the cameras' user name and password, and choose **Start ONVIF**.
3. Every RTSP address is listed, including each channel of a recorder (NVR). View all cameras together, up to 9 at a time, or only one.

Found cameras can also be chosen in the other projects under **ONVIF discovery**. If cameras have different logins, scan once with each.

If nothing is found, check that ONVIF is turned on in the camera (some brands need a separate ONVIF user), allow Python in the computer's firewall, or enter the IP address of one camera. Many routers block discovery between Wi-Fi and cable or on guest networks.

## Using a CCTV camera

1. Connect the computer to the same network as the camera.
2. Open a project, choose **CCTV / IP camera** and enter its RTSP address, for example `rtsp://user:password@192.168.1.20:554/stream1`. The exact path is in the camera's manual.
3. Use the camera's sub stream if it has one, except for attendance. It needs much less CPU.

If the password contains characters such as `@` or `#`, write them URL-encoded (`%40`, `%23`).

## CPU use

One session runs at a time, at 3 frames per second, and the model is skipped while the picture is still. To change this, set these environment variables before starting the service:

| Variable | Default | Effect |
| --- | --- | --- |
| `VISIONHUB_AI_FPS` | `3` | Detections per second. Lower uses less CPU |
| `VISIONHUB_AI_THREADS` | `2` | CPU threads used by the model |
| `VISIONHUB_STREAM_FPS` | `8` | CCTV pictures per second shown in the browser |
| `VISIONHUB_GRID_FPS` | `4` | Pictures per second when all cameras are shown together |

## Privacy

Video is processed on your computer and is not saved. Results, employee names, small face pictures and face data are stored only in `ai-services/data/visionhub.db`, which Git ignores. Camera passwords are never stored: they stay in the open page until it is reloaded. Deleting an employee also deletes their face data and attendance. Get consent before adding photos of other people.

The service accepts connections only from the same computer. It has no login, so do not expose it to a network or the internet.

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
