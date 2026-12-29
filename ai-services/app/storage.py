"""Local SQLite database: employees, attendance, alerts and finished sessions.

Times are stored in the computer's local time, because a working day is a local idea.
"""

import json
import sqlite3
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime

import numpy as np

from app import config
from app.detectors.faces import Employee

SCHEMA = """
CREATE TABLE IF NOT EXISTS employees (
    id TEXT PRIMARY KEY COLLATE NOCASE,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS face_samples (
    id INTEGER PRIMARY KEY,
    employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    embedding BLOB NOT NULL,
    picture BLOB NOT NULL
);
CREATE INDEX IF NOT EXISTS face_samples_employee ON face_samples(employee_id);
CREATE TABLE IF NOT EXISTS attendance (
    employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    marked_at TEXT NOT NULL,
    confidence REAL NOT NULL,
    source TEXT NOT NULL,
    PRIMARY KEY (day, employee_id)
);
CREATE TABLE IF NOT EXISTS alerts (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    confidence REAL NOT NULL,
    source TEXT NOT NULL,
    detected_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    project TEXT NOT NULL,
    source TEXT NOT NULL,
    started_at TEXT NOT NULL,
    duration_seconds INTEGER NOT NULL,
    summary TEXT NOT NULL
);
"""

HISTORY_LIMIT = 50


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    """One transaction: committed at the end, or rolled back if anything fails."""
    connection = sqlite3.connect(config.DATABASE, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def initialise() -> None:
    config.DATABASE.parent.mkdir(parents=True, exist_ok=True)
    with connect() as db:
        db.execute("PRAGMA journal_mode = WAL")
        db.executescript(SCHEMA)


def now_text() -> str:
    """Local time with its UTC offset, which browsers read correctly."""
    return datetime.now().astimezone().isoformat(timespec="seconds")


# Employees


def list_employees() -> list[dict]:
    with connect() as db:
        rows = db.execute(
            """SELECT employees.id, name, created_at, COUNT(face_samples.id) AS photos
               FROM employees LEFT JOIN face_samples ON employee_id = employees.id
               GROUP BY employees.id ORDER BY name COLLATE NOCASE"""
        ).fetchall()
    return [
        {"id": r["id"], "name": r["name"], "photoCount": r["photos"], "createdAt": r["created_at"]}
        for r in rows
    ]


def load_faces() -> list[Employee]:
    with connect() as db:
        rows = db.execute(
            """SELECT employees.id, name, embedding
               FROM employees JOIN face_samples ON employee_id = employees.id"""
        ).fetchall()
    grouped: dict[tuple[str, str], list[np.ndarray]] = {}
    for row in rows:
        sample = np.frombuffer(row["embedding"], dtype=np.float32)
        grouped.setdefault((row["id"], row["name"]), []).append(sample)
    return [Employee(id, name, np.array(samples)) for (id, name), samples in grouped.items()]


def employee_exists(employee_id: str) -> bool:
    with connect() as db:
        row = db.execute("SELECT 1 FROM employees WHERE id = ?", (employee_id,)).fetchone()
    return row is not None


def add_employee(employee_id: str, name: str, samples: list[tuple[np.ndarray, bytes]]) -> None:
    """Raises sqlite3.IntegrityError if the ID is taken."""
    with connect() as db:
        db.execute(
            "INSERT INTO employees (id, name, created_at) VALUES (?, ?, ?)",
            (employee_id, name, now_text()),
        )
        _add_samples(db, employee_id, samples)


def add_photos(employee_id: str, samples: list[tuple[np.ndarray, bytes]]) -> None:
    with connect() as db:
        _add_samples(db, employee_id, samples)


def _add_samples(
    db: sqlite3.Connection, employee_id: str, samples: list[tuple[np.ndarray, bytes]]
) -> None:
    db.executemany(
        "INSERT INTO face_samples (employee_id, embedding, picture) VALUES (?, ?, ?)",
        [(employee_id, embedding.tobytes(), picture) for embedding, picture in samples],
    )


def delete_employee(employee_id: str) -> bool:
    """Also deletes the employee's face data and attendance."""
    with connect() as db:
        return db.execute("DELETE FROM employees WHERE id = ?", (employee_id,)).rowcount > 0


def get_picture(employee_id: str) -> bytes | None:
    with connect() as db:
        row = db.execute(
            "SELECT picture FROM face_samples WHERE employee_id = ? ORDER BY id LIMIT 1",
            (employee_id,),
        ).fetchone()
    return row["picture"] if row else None


# Attendance


def mark_attendance(employee: Employee, confidence: float, source: str, *, save: bool) -> dict:
    """Marks an employee present for today. If they already are, the first mark is kept."""
    now = now_text()
    day = now[:10]
    mark = {"marked_at": now, "confidence": confidence, "source": source}
    if save:
        with connect() as db:
            db.execute(
                """INSERT INTO attendance (employee_id, day, marked_at, confidence, source)
                   SELECT id, ?, ?, ?, ? FROM employees WHERE id = ?
                   ON CONFLICT DO NOTHING""",
                (day, now, confidence, source, employee.id),
            )
            saved = db.execute(
                "SELECT * FROM attendance WHERE employee_id = ? AND day = ?", (employee.id, day)
            ).fetchone()
            # The row is missing only if the employee was deleted during the session.
            mark = saved or mark
    return {
        "employeeId": employee.id,
        "name": employee.name,
        "markedAt": mark["marked_at"],
        "confidence": mark["confidence"],
        "sourceLabel": mark["source"],
    }


def get_attendance(day: str) -> list[dict]:
    """Everyone enrolled by that day, with their mark if they have one."""
    is_past = day < now_text()[:10]
    with connect() as db:
        rows = db.execute(
            """SELECT id, name, marked_at, confidence, source
               FROM employees
               LEFT JOIN attendance ON employee_id = employees.id AND day = :day
               WHERE substr(created_at, 1, 10) <= :day OR marked_at IS NOT NULL
               ORDER BY name COLLATE NOCASE""",
            {"day": day},
        ).fetchall()
    return [
        {
            "id": r["id"],
            "name": r["name"],
            "status": "present" if r["marked_at"] else "absent" if is_past else "notMarked",
            "markedAt": r["marked_at"],
            "confidence": r["confidence"],
            "sourceLabel": r["source"],
        }
        for r in rows
    ]


def get_attendance_history(limit: int = 10) -> list[dict]:
    """The latest days before today on which anybody was marked."""
    with connect() as db:
        rows = db.execute(
            """SELECT day, COUNT(*) AS present,
                      (SELECT COUNT(*) FROM employees WHERE substr(created_at, 1, 10) <= day) AS total
               FROM attendance WHERE day < ? GROUP BY day ORDER BY day DESC LIMIT ?""",
            (now_text()[:10], limit),
        ).fetchall()
    return [{"day": r["day"], "present": r["present"], "total": r["total"]} for r in rows]


# Alerts and sessions


def add_alert(hazard: str, confidence: float, source: str) -> dict:
    alert = {
        "id": str(uuid.uuid4()),
        "type": hazard,
        "confidence": confidence,
        "sourceLabel": source,
        "detectedAt": now_text(),
    }
    with connect() as db:
        db.execute(
            """INSERT INTO alerts (id, type, confidence, source, detected_at)
               VALUES (:id, :type, :confidence, :sourceLabel, :detectedAt)""",
            alert,
        )
    return alert


def list_alerts(limit: int = HISTORY_LIMIT) -> list[dict]:
    with connect() as db:
        rows = db.execute(
            "SELECT * FROM alerts ORDER BY detected_at DESC, rowid DESC LIMIT ?", (limit,)
        ).fetchall()
    return [
        {
            "id": r["id"],
            "type": r["type"],
            "confidence": r["confidence"],
            "sourceLabel": r["source"],
            "detectedAt": r["detected_at"],
        }
        for r in rows
    ]


def save_session(
    session_id: str,
    project: str,
    source: str,
    started_at: str,
    duration_seconds: int,
    summary: dict,
) -> None:
    with connect() as db:
        db.execute(
            "INSERT INTO sessions VALUES (?, ?, ?, ?, ?, ?)",
            (session_id, project, source, started_at, duration_seconds, json.dumps(summary)),
        )


def list_sessions(project: str | None = None, limit: int = HISTORY_LIMIT) -> list[dict]:
    with connect() as db:
        rows = db.execute(
            """SELECT * FROM sessions WHERE :project IS NULL OR project = :project
               ORDER BY started_at DESC, rowid DESC LIMIT :limit""",
            {"project": project, "limit": limit},
        ).fetchall()
    return [
        {
            "id": r["id"],
            "projectSlug": r["project"],
            "sourceLabel": r["source"],
            "startedAt": r["started_at"],
            "durationSeconds": r["duration_seconds"],
            **json.loads(r["summary"]),
        }
        for r in rows
    ]


def count_detections() -> int:
    """People counted, helmets checked, alerts raised and attendance marked."""
    with connect() as db:
        return db.execute(
            """SELECT (SELECT COUNT(*) FROM alerts) + (SELECT COUNT(*) FROM attendance)
                 + (SELECT COALESCE(SUM(COALESCE(json_extract(summary, '$.totalPeople'), 0)
                      + COALESCE(json_extract(summary, '$.withHelmet'), 0)
                      + COALESCE(json_extract(summary, '$.withoutHelmet'), 0)), 0) FROM sessions)"""
        ).fetchone()[0]
