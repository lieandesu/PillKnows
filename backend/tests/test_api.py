import pytest
from fastapi.testclient import TestClient

from app import gemini, rxnorm
from app.main import app
from app.models import Medicine

from .conftest import SEED, fake_lookup


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr("app.main.READER", "gemini")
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


@pytest.mark.parametrize("data,status", [(b"", 400), (b"12345", 413)])
def test_invalid_size_skips_reader(client, monkeypatch, data, status):
    monkeypatch.setattr("app.main.MAX_PHOTO_BYTES", 4)
    monkeypatch.setattr(gemini, "read_box", lambda *_: pytest.fail("Unexpected reader call"))
    response = client.post("/scan", files={"image": ("a.jpg", data, "image/jpeg")})
    assert response.status_code == status


@pytest.mark.parametrize("strength", ["true", "NaN", "1e999", '"500"', None])
def test_scan_rejects_invalid_output_without_leaking_details(client, monkeypatch, strength):
    from types import SimpleNamespace

    from google import genai

    def create(**kwargs):
        if strength is None:
            raise RuntimeError("private provider details")
        return SimpleNamespace(output_text=(
            '{"product_name":"private label","dosage_form":null,"ingredients":['
            '{"name":null,"unit":null,"raw_text":null,"strength_value":' + strength + '}]}'
        ))

    monkeypatch.setenv("GEMINI_API_KEY", "test")
    monkeypatch.setenv("GEMINI_MODEL", "test")
    stub = SimpleNamespace(interactions=SimpleNamespace(create=create))
    monkeypatch.setattr(genai, "Client", lambda **kwargs: stub)
    response = client.post("/scan", files={"image": ("a.jpg", b"x", "image/jpeg")})
    assert response.status_code == 502
    assert "private" not in response.text


def test_windows_reader(client, monkeypatch):
    async def lines(data):
        assert data == b"test"
        return ["Biogesic", "Paracetamol 500 mg", "Tablet"]

    monkeypatch.setattr("app.main.READER", "windows")
    monkeypatch.setattr("app.local_reader.read_lines", lines)
    assert client.get("/reader").json() == {"provider": "windows"}
    response = client.post("/scan", files={"image": ("label.png", b"test", "image/png")})
    assert response.headers["cache-control"] == "no-store"
    assert response.json()["review_lines"] == ["Biogesic", "Paracetamol 500 mg", "Tablet"]
    assert response.json()["ingredients"][0]["strength_value"] == 500


def test_local_reader_leaves_unclear_text_blank():
    from app.local_reader import parse

    assert parse(["Unrelated sign"]).ingredients == []
    item = parse(["Paracetamol 5OO mg"]).ingredients[0]
    assert item.strength_value is None and item.unit is None
    item = parse(["Paracetamol 5 mg / 5 mL"]).ingredients[0]
    assert item.unit == "mg / 5 mL"
