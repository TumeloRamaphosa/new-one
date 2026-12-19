from fastapi.testclient import TestClient

from studex_factory.server import app


def test_demo_is_standalone():
    with TestClient(app) as client:
        assert 'href="/studbot"' in client.get("/").text
        page = client.get("/studbot")
        assert page.status_code == 200
        assert "FICTIONAL DEMO" in page.text
        assert "/api/" not in page.text
        assert "fetch(" not in page.text
