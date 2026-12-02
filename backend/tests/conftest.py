import pytest
from fastapi.testclient import TestClient

from prelegal_backend.main import create_app


def sign_up(client, email="jane@example.com", password="correct horse", name="Jane Doe"):
    response = client.post("/api/auth/signup", json={"name": name, "email": email, "password": password})
    assert response.status_code == 201, response.text
    return response.json()


@pytest.fixture
def anon_client(tmp_path):
    app = create_app(database_path=tmp_path / "db.sqlite", static_dir=tmp_path / "none")
    with TestClient(app) as client:
        yield client


@pytest.fixture
def client(anon_client):
    """A client signed in as Jane."""
    sign_up(anon_client)
    return anon_client
