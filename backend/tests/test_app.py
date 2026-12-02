import sqlite3

import pytest
from fastapi.testclient import TestClient

from prelegal_backend.main import create_app


@pytest.fixture
def static_dir(tmp_path):
    static = tmp_path / "static"
    (static / "login").mkdir(parents=True)
    (static / "index.html").write_text("<h1>home</h1>")
    (static / "login" / "index.html").write_text("<h1>login</h1>")
    return static


def make_client(tmp_path, static_dir=None):
    app = create_app(
        database_path=tmp_path / "prelegal.db",
        static_dir=static_dir or tmp_path / "no-static",
    )
    return TestClient(app)


def test_health(tmp_path):
    with make_client(tmp_path) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_startup_recreates_database(tmp_path):
    db = tmp_path / "prelegal.db"
    db.write_text("not a database")

    with make_client(tmp_path):
        with sqlite3.connect(db) as conn:
            assert conn.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0


def test_serves_static_frontend(tmp_path, static_dir):
    with make_client(tmp_path, static_dir) as client:
        assert "home" in client.get("/").text
        assert "login" in client.get("/login/").text
        assert client.get("/api/health").json() == {"status": "ok"}


def test_unknown_api_route_is_404_even_with_static(tmp_path, static_dir):
    with make_client(tmp_path, static_dir) as client:
        assert client.get("/api/nope").status_code == 404


def test_runs_without_static_dir(tmp_path):
    with make_client(tmp_path) as client:
        assert client.get("/").status_code == 404
