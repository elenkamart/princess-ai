import base64
import json

import httpx
from fastapi.testclient import TestClient

from app.api.v1.routes import try_on as route
from app.main import app
from app.services.try_on import TryOnService

client = TestClient(app)
PHOTO = "data:image/jpeg;base64," + base64.b64encode(b"\xff\xd8\xff" + b"0" * 64).decode()


def use_service(monkeypatch, handler=None, key="test-key"):
    transport = httpx.MockTransport(handler) if handler else None
    monkeypatch.setattr(route, "get_service", lambda: TryOnService(key, "gemini-test", transport=transport))


def test_list_looks() -> None:
    response = client.get("/api/v1/try-on/looks")
    assert response.status_code == 200
    assert "emerald" in response.json()["looks"]


def test_not_configured(monkeypatch, paid_user) -> None:
    use_service(monkeypatch, key="")
    response = client.post("/api/v1/try-on", headers=paid_user, json={"look_id": "emerald", "photo": PHOTO})
    assert response.status_code == 503
    assert response.json()["code"] == "not_configured"


def test_unknown_look(monkeypatch, paid_user) -> None:
    use_service(monkeypatch)
    response = client.post("/api/v1/try-on", headers=paid_user, json={"look_id": "nope", "photo": PHOTO})
    assert response.status_code == 404


def test_bad_photo(monkeypatch, paid_user) -> None:
    use_service(monkeypatch)
    response = client.post("/api/v1/try-on", headers=paid_user, json={"look_id": "emerald", "photo": "data:text/plain;base64," + "A" * 40})
    assert response.status_code == 400
    assert response.json()["code"] == "bad_photo"


def test_generates_image(monkeypatch, paid_user) -> None:
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        seen["key"] = request.headers.get("x-goog-api-key")
        seen["body"] = json.loads(request.content)
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"inlineData": {"mimeType": "image/png", "data": "iVBORw0KGgo="}}]}}]})

    use_service(monkeypatch, handler)
    response = client.post("/api/v1/try-on", headers=paid_user, json={"look_id": "olive", "photo": PHOTO})
    assert response.status_code == 200
    assert response.json()["image"] == "data:image/png;base64,iVBORw0KGgo="
    assert "gemini-test:generateContent" in seen["url"]
    assert seen["key"] == "test-key"
    parts = seen["body"]["contents"][0]["parts"]
    assert len(parts) == 3 and parts[1]["inline_data"]["mime_type"] == "image/jpeg"
    assert seen["body"]["generationConfig"]["responseModalities"] == ["IMAGE"]


def test_provider_returns_no_image(monkeypatch, paid_user) -> None:
    use_service(monkeypatch, lambda r: httpx.Response(200, json={"promptFeedback": {"blockReason": "SAFETY"}}))
    response = client.post("/api/v1/try-on", headers=paid_user, json={"look_id": "rose", "photo": PHOTO})
    assert response.status_code == 422
    assert "SAFETY" in response.json()["detail"]


def test_provider_rate_limit(monkeypatch, paid_user) -> None:
    use_service(monkeypatch, lambda r: httpx.Response(429, json={}))
    response = client.post("/api/v1/try-on", headers=paid_user, json={"look_id": "rose", "photo": PHOTO})
    assert response.status_code == 429


def test_provider_quota(monkeypatch, paid_user) -> None:
    use_service(monkeypatch, lambda r: httpx.Response(429, json={"error": {"message": "You exceeded your current quota"}}))
    response = client.post("/api/v1/try-on", headers=paid_user, json={"look_id": "rose", "photo": PHOTO})
    assert response.status_code == 429
    assert response.json()["code"] == "quota_exceeded"


def test_requires_login(monkeypatch) -> None:
    use_service(monkeypatch)
    response = client.post("/api/v1/try-on", json={"look_id": "rose", "photo": PHOTO})
    assert response.status_code == 401


def test_spends_one_credit_and_refunds_failures(monkeypatch, paid_user, fresh_store) -> None:
    ok = lambda r: httpx.Response(200, json={"candidates": [{"content": {"parts": [{"inlineData": {"mimeType": "image/png", "data": "iVBORw0KGgo="}}]}}]})
    use_service(monkeypatch, ok)
    response = client.post("/api/v1/try-on", headers=paid_user, json={"look_id": "rose", "photo": PHOTO})
    assert response.status_code == 200 and response.json()["credits"] == 2
    use_service(monkeypatch, lambda r: httpx.Response(500, json={}))
    response = client.post("/api/v1/try-on", headers=paid_user, json={"look_id": "rose", "photo": PHOTO})
    assert response.status_code == 502
    assert fresh_store.credits("buyer@example.com") == 2


def test_no_credits(monkeypatch, paid_user, fresh_store) -> None:
    fresh_store.remove_credits("buyer@example.com", 99)
    use_service(monkeypatch)
    response = client.post("/api/v1/try-on", headers=paid_user, json={"look_id": "rose", "photo": PHOTO})
    assert response.status_code == 402
    assert response.json()["code"] == "no_credits"


def test_height_and_size_reach_the_prompt(monkeypatch, paid_user) -> None:
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["text"] = json.loads(request.content)["contents"][0]["parts"][0]["text"]
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"inlineData": {"mimeType": "image/png", "data": "iVBORw0KGgo="}}]}}]})

    use_service(monkeypatch, handler)
    response = client.post("/api/v1/try-on", headers=paid_user, json={"look_id": "rose", "photo": PHOTO, "height_cm": 158, "size": "XL"})
    assert response.status_code == 200
    assert "158 cm tall" in seen["text"] and "size XL" in seen["text"]


def test_rejects_impossible_height(monkeypatch, paid_user) -> None:
    use_service(monkeypatch)
    response = client.post("/api/v1/try-on", headers=paid_user, json={"look_id": "rose", "photo": PHOTO, "height_cm": 20})
    assert response.status_code == 422
