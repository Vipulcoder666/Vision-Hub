# VisionHub

A web platform that brings several computer vision projects into one dashboard.

| Project | Purpose |
| --- | --- |
| Human Detection | Detect and count people in a video feed |
| Attendance System | Mark employee attendance from office CCTV cameras |
| Fire & Smoke Detection | Raise alerts for visible fire and smoke |
| Safety Cap Detection | Check whether people on site are wearing helmets |
| ONVIF Camera Discovery | Find ONVIF cameras on the local network |

## Status

The frontend is complete in demo mode. There is no backend or model integration yet.

- **Works in the browser:** webcam preview, local video playback, attendance CSV export.
- **Demo data:** all detection results, attendance records, discovered cameras and history.
- **Needs the Python services:** CCTV/RTSP streams, model inference, real ONVIF discovery.

## Getting started

Requires Node.js 22.13 or later.

```bash
cd client
npm install
npm run dev
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests |

## Structure

Everything is in `client/src`:

| Folder | Contents |
| --- | --- |
| `pages/` | One component per route |
| `components/` | Shared UI, navigation and feature components |
| `hooks/` | Video source, detection session, camera discovery and data loading |
| `services/` | The only code that provides data to pages |
| `mocks/` | Demo data, imported only by services |

To connect a backend, replace the functions in `services/`. Request functions return promises, and live feeds take a callback and return a function that stops them, so an HTTP call or a WebSocket fits the same shape.
