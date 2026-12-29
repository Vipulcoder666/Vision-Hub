import pytest
from fastapi.testclient import TestClient

from app import config, main, projects, storage
from app.detectors.yolo import Detection


class FakeDetector:
    def detect(self, frame):
        return [Detection((10, 10, 50, 90), "person", 0.9)]


@pytest.fixture
def database(monkeypatch, tmp_path):
    monkeypatch.setattr(config, "DATABASE", tmp_path / "test.db")
    storage.initialise()


@pytest.fixture
def client(database, monkeypatch, tmp_path):
    """The service with empty model files and a detector that always sees one person."""
    for project in projects.PROJECTS.values():
        for name in project.models:
            (tmp_path / name).touch()
    monkeypatch.setattr(config, "MODELS_DIR", tmp_path)
    monkeypatch.setattr(config, "AI_FPS", 50)
    monkeypatch.setattr(projects, "load_detector", lambda *_: FakeDetector())
    with TestClient(main.app, base_url="http://localhost") as test_client:
        yield test_client
