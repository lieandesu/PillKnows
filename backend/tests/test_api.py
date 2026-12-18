import pytest
from fastapi.testclient import TestClient

from app import gemini, rxnorm
from app.main import app
from app.models import Medicine

from .conftest import SEED, fake_lookup


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr("app.main.load_seed", lambda: SEED)
    monkeypatch.setattr(rxnorm, "find_ingredient", fake_lookup)
    with TestClient(app) as test_client:
        yield test_client


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_resolve(client):
    ingredient = {"name": "Paracetamol", "strength_value": 500, "unit": "mg",
                  "raw_text": "Paracetamol 500mg"}  # fmt: skip
    body = {"product_name": "Box", "dosage_form": None, "ingredients": [ingredient]}
    result = client.post("/resolve", json=body).json()
    assert result["ingredients"][0]["ingredient"] == "acetaminophen"
    assert [f["code"] for f in result["flags"]] == ["FIELD_UNREADABLE"]


def test_scan_rejects_non_images(client):
    response = client.post("/scan", files={"image": ("a.txt", b"hi", "text/plain")})
    assert response.status_code == 415


def test_scan_without_key_says_so(client, monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    response = client.post("/scan", files={"image": ("a.jpg", b"x", "image/jpeg")})
    assert response.status_code == 503
    assert "GEMINI_API_KEY" in response.json()["detail"]


def test_scan_surfaces_gemini_errors(client, monkeypatch):
    def broken(image: bytes, mime_type: str) -> Medicine:
        raise gemini.GeminiFailed("Gemini call failed: quota exceeded")

    monkeypatch.setattr(gemini, "read_box", broken)
    response = client.post("/scan", files={"image": ("a.jpg", b"x", "image/jpeg")})
    assert response.status_code == 502
    assert "quota exceeded" in response.json()["detail"]
