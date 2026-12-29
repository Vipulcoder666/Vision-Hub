"""Employee enrolment: photos in, face data out."""

import re
import sqlite3
from typing import Annotated

import cv2
import numpy as np
from fastapi import APIRouter, File, Form, HTTPException, Response, UploadFile

from app import storage
from app.detectors.faces import (
    DIFFERENT_PERSON,
    SAME_PERSON,
    SAME_PHOTO,
    PhotoError,
    find_consistent,
)
from app.projects import PROJECTS, load_face_encoder

MIN_PHOTOS = 3
MAX_PHOTOS = 20
MAX_PHOTO_BYTES = 15 * 1024 * 1024
EMPLOYEE_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,31}")
MAX_NAME_LENGTH = 80

router = APIRouter(prefix="/employees")
Photos = Annotated[list[UploadFile], File()]
Sample = tuple[np.ndarray, bytes]


@router.get("")
def list_employees() -> list[dict]:
    return storage.list_employees()


@router.post("", status_code=201)
def add_employee(
    employee_id: Annotated[str, Form(alias="id")], name: Annotated[str, Form()], photos: Photos
) -> dict:
    employee_id, name = employee_id.strip(), " ".join(name.split())
    if not EMPLOYEE_ID.fullmatch(employee_id):
        raise _error(422, "Use only letters, numbers, - and _ in the employee ID (32 at most).")
    if not 0 < len(name) <= MAX_NAME_LENGTH:
        raise _error(422, f"Enter a name of up to {MAX_NAME_LENGTH} characters.")
    if storage.employee_exists(employee_id):
        raise _error(409, f"Employee ID {employee_id} is already used.")

    samples, rejected = _read_photos(photos, existing=None)
    if len(samples) < MIN_PHOTOS:
        raise _error(
            422,
            f"{MIN_PHOTOS} clear photos are needed, but only {len(samples)} could be used.",
            rejected,
        )
    try:
        storage.add_employee(employee_id, name, samples)
    except sqlite3.IntegrityError:
        raise _error(409, f"Employee ID {employee_id} is already used.") from None
    return _summary(employee_id, samples, rejected)


@router.post("/{employee_id}/photos", status_code=201)
def add_photos(employee_id: str, photos: Photos) -> dict:
    existing = next(
        (e.samples for e in storage.load_faces() if e.id.lower() == employee_id.lower()), None
    )
    if existing is None:
        raise _error(404, "This employee no longer exists.")

    samples, rejected = _read_photos(photos, existing)
    if not samples:
        raise _error(422, "None of these photos could be used.", rejected)
    try:
        storage.add_photos(employee_id, samples)
    except sqlite3.IntegrityError:
        raise _error(404, "This employee no longer exists.") from None
    return _summary(employee_id, samples, rejected)


@router.delete("/{employee_id}", status_code=204)
def delete_employee(employee_id: str) -> None:
    if not storage.delete_employee(employee_id):
        raise _error(404, "This employee no longer exists.")


@router.get("/{employee_id}/photo")
def get_photo(employee_id: str) -> Response:
    picture = storage.get_picture(employee_id)
    if picture is None:
        raise _error(404, "This employee no longer exists.")
    return Response(picture, media_type="image/jpeg", headers={"Cache-Control": "no-store"})


def _error(status: int, message: str, rejected: list[dict] | None = None) -> HTTPException:
    return HTTPException(status, {"message": message, "rejected": rejected or []})


def _read_photos(
    photos: list[UploadFile], existing: np.ndarray | None
) -> tuple[list[Sample], list[dict]]:
    """Returns the usable photos, and the reason each other photo was left out."""
    if PROJECTS["attendance"].missing_models():
        raise _error(503, "The face models are missing. Run: python scripts/download_models.py")
    if len(photos) > MAX_PHOTOS:
        raise _error(422, f"Add at most {MAX_PHOTOS} photos at a time.")

    encoder = load_face_encoder()
    samples: list[Sample] = []
    names: list[str] = []
    rejected: list[dict] = []
    for photo in photos:
        file_name = photo.filename or "Photo"
        try:
            embedding, face = encoder.encode_photo(_decode(photo))
            known = [sample for sample, _ in samples]
            if existing is not None:
                known.extend(existing)
            if any(float(embedding @ other) > SAME_PHOTO for other in known):
                raise PhotoError("Nearly the same as another photo")
            if existing is not None and np.median(existing @ embedding) < SAME_PERSON:
                raise PhotoError("Does not look like this employee")
        except PhotoError as error:
            rejected.append({"fileName": file_name, "reason": str(error)})
            continue
        samples.append((embedding, cv2.imencode(".jpg", face)[1].tobytes()))
        names.append(file_name)

    if existing is None and samples:
        keep = find_consistent(np.array([embedding for embedding, _ in samples]))
        rejected.extend(
            {"fileName": file_name, "reason": "Does not match the other photos"}
            for index, file_name in enumerate(names)
            if index not in keep
        )
        samples = [samples[index] for index in keep]
    return samples, rejected


def _decode(photo: UploadFile) -> np.ndarray:
    data = photo.file.read(MAX_PHOTO_BYTES + 1)
    if len(data) > MAX_PHOTO_BYTES:
        raise PhotoError("Larger than 15 MB")
    try:
        # Also applies the rotation stored by phone cameras.
        image = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR) if data else None
    except cv2.error:
        image = None
    if image is None:
        raise PhotoError("Not a readable picture. Use JPG or PNG")
    return image


def _summary(employee_id: str, samples: list[Sample], rejected: list[dict]) -> dict:
    return {
        "photosAdded": len(samples),
        "rejected": rejected,
        "similarTo": _find_similar(employee_id, samples),
    }


def _find_similar(employee_id: str, samples: list[Sample]) -> str | None:
    """Name of another employee who looks so similar that the camera may confuse them."""
    embeddings = np.array([embedding for embedding, _ in samples])
    highest, name = DIFFERENT_PERSON, None
    for employee in storage.load_faces():
        if employee.id.lower() == employee_id.lower():
            continue
        similarity = float((employee.samples @ embeddings.T).max())
        if similarity >= highest:
            highest, name = similarity, employee.name
    return name
