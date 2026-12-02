import sqlite3

from prelegal_backend.db import init_db


def columns(path, table):
    with sqlite3.connect(path) as conn:
        return [row[1] for row in conn.execute(f"PRAGMA table_info({table})")]


def test_init_db_creates_tables(tmp_path):
    db = tmp_path / "data" / "prelegal.db"

    init_db(db)

    assert columns(db, "users") == ["id", "email", "name", "password_hash", "created_at"]
    assert columns(db, "sessions") == ["token", "user_id", "created_at"]
    assert columns(db, "drafts") == [
        "id", "user_id", "document_id", "title", "fields", "messages", "created_at", "updated_at",
    ]


def test_init_db_starts_from_scratch(tmp_path):
    db = tmp_path / "prelegal.db"
    init_db(db)
    with sqlite3.connect(db) as conn:
        conn.execute("INSERT INTO users (email, name, password_hash) VALUES ('a@b.c', 'A', 'x')")

    init_db(db)

    with sqlite3.connect(db) as conn:
        assert conn.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0


def test_users_email_is_unique(tmp_path):
    db = tmp_path / "prelegal.db"
    init_db(db)
    with sqlite3.connect(db) as conn:
        conn.execute("INSERT INTO users (email, name, password_hash) VALUES ('a@b.c', 'A', 'x')")
        try:
            conn.execute("INSERT INTO users (email, name, password_hash) VALUES ('a@b.c', 'B', 'y')")
        except sqlite3.IntegrityError:
            return
    raise AssertionError("duplicate email was accepted")
