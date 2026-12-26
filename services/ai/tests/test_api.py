"""Testes de contrato HTTP do serviço de IA."""

from fastapi.testclient import TestClient

from konze_ai.main import create_app


def test_health() -> None:
    client = TestClient(create_app())
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "konze-ai", "version": "0.1.0"}


def test_rejects_empty_mileage_payload() -> None:
    client = TestClient(create_app())
    response = client.post("/v1/ocr/mileage", json={"text": ""})
    assert response.status_code == 422


def test_mileage_endpoint_returns_reading() -> None:
    client = TestClient(create_app())
    response = client.post("/v1/ocr/mileage", json={"text": "Odômetro 45.320 km Bateria 78%"})
    assert response.status_code == 200
    body = response.json()
    assert body["km"] == 45320
    assert body["battery_percent"] == 78
    assert body["needs_review"] is False


def test_assistant_endpoint_answers_and_hands_off() -> None:
    client = TestClient(create_app())
    answered = client.post(
        "/v1/assistant/answer", json={"question": "Como mando o comprovante do PIX?"}
    )
    assert answered.status_code == 200
    assert answered.json()["matched_id"] == "comprovante-pix"
    assert answered.json()["handoff"] is False

    handoff = client.post("/v1/assistant/answer", json={"question": "Qual a capital da França?"})
    assert handoff.status_code == 200
    assert handoff.json()["handoff"] is True


def test_faq_listing_filters_by_topic() -> None:
    client = TestClient(create_app())
    response = client.get("/v1/assistant/faq", params={"topic": "Quilometragem"})
    assert response.status_code == 200
    ids = {item["id"] for item in response.json()}
    assert ids == {"franquia-km", "foto-painel"}
