from fastapi.testclient import TestClient

from tetris_app import app

client = TestClient(app)


def test_home_serves_single_page_game():
    response = client.get("/")
    assert response.status_code == 200
    assert 'id="game-canvas"' in response.text
    assert "<canvas" in response.text


def test_static_assets_are_served():
    response = client.get("/static/game.js")
    assert response.status_code == 200
    assert "function hardDrop()" in response.text


def test_health_endpoint_reports_service():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_high_score_api_validates_and_returns_score():
    response = client.post("/api/high-score", json={"score": 1200})
    assert response.status_code == 200
    assert response.json() == {"score": 1200}
    assert client.get("/api/high-score").json() == {"score": 1200}


def test_high_score_rejects_negative_and_out_of_range_values():
    assert client.post("/api/high-score", json={"score": -1}).status_code == 422
    assert client.post("/api/high-score", json={"score": 2**40}).status_code == 422
