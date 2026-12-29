"""Saved results: attendance, sessions, alerts and the dashboard overview."""

from datetime import date

from fastapi import APIRouter, HTTPException

from app import storage
from app.projects import PROJECTS

ACTIVITY_LIMIT = 8

router = APIRouter()


@router.get("/attendance")
def get_attendance(day: date) -> list[dict]:
    return storage.get_attendance(day.isoformat())


@router.get("/attendance/history")
def get_attendance_history() -> list[dict]:
    return storage.get_attendance_history()


@router.get("/sessions/{project}")
def list_sessions(project: str) -> list[dict]:
    if project not in PROJECTS:
        raise HTTPException(404)
    return storage.list_sessions(project)


@router.get("/alerts")
def list_alerts() -> list[dict]:
    return storage.list_alerts()


def recent_activity() -> list[dict]:
    events = [
        {
            "id": alert["id"],
            "projectSlug": "fire-smoke-detection",
            "message": f"{alert['type'].capitalize()} detected on {alert['sourceLabel']}",
            "occurredAt": alert["detectedAt"],
            "isAlert": True,
        }
        for alert in storage.list_alerts(ACTIVITY_LIMIT)
    ] + [
        {
            "id": session["id"],
            "projectSlug": session["projectSlug"],
            "message": f"{_describe(session)} on {session['sourceLabel']}",
            "occurredAt": session["startedAt"],
            "isAlert": False,
        }
        for session in storage.list_sessions(limit=ACTIVITY_LIMIT)
    ]
    events.sort(key=lambda event: event["occurredAt"], reverse=True)
    return events[:ACTIVITY_LIMIT]


def _describe(session: dict) -> str:
    match session["projectSlug"]:
        case "human-detection":
            return f"{_count(session['totalPeople'], 'person', 'people')} counted"
        case "attendance":
            return f"{_count(session['recognised'], 'employee', 'employees')} recognised"
        case "safety-cap-detection":
            total = session["withHelmet"] + session["withoutHelmet"]
            people = _count(total, "person", "people")
            return f"{people} checked, {session['withoutHelmet']} without a helmet,"
        case _:
            return f"Session finished with {_count(session['alerts'], 'alert', 'alerts')}"


def _count(number: int, singular: str, plural: str) -> str:
    return f"{number} {singular if number == 1 else plural}"
