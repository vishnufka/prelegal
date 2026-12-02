from prelegal_backend.auth import hash_password, verify_password

from .conftest import sign_up


def test_password_hashes_are_salted_and_verifiable():
    first, second = hash_password("s3cret-pass"), hash_password("s3cret-pass")

    assert first != second and "s3cret-pass" not in first
    assert verify_password("s3cret-pass", first)
    assert not verify_password("wrong-pass", first)


def test_sign_up_signs_the_user_in(anon_client):
    user = sign_up(anon_client, email="  Jane@Example.com ")

    assert user == {"name": "Jane Doe", "email": "jane@example.com"}
    cookie = anon_client.cookies.get("prelegal_session")
    assert cookie
    assert anon_client.get("/api/auth/me").json() == user


def test_session_cookie_is_http_only(anon_client):
    response = anon_client.post(
        "/api/auth/signup", json={"name": "Jane", "email": "jane@example.com", "password": "correct horse"}
    )

    header = response.headers["set-cookie"].lower()
    assert "httponly" in header and "samesite=lax" in header


def test_me_is_401_when_signed_out(anon_client):
    assert anon_client.get("/api/auth/me").status_code == 401


def test_duplicate_email_is_rejected(anon_client):
    sign_up(anon_client)

    response = anon_client.post(
        "/api/auth/signup", json={"name": "Other", "email": "JANE@example.com", "password": "another pass"}
    )

    assert response.status_code == 409
    assert "already" in response.json()["detail"]


def test_sign_up_validates_input(anon_client):
    short = {"name": "Jane", "email": "jane@example.com", "password": "short"}
    bad_email = {"name": "Jane", "email": "not-an-email", "password": "long enough"}
    no_name = {"name": "  ", "email": "jane@example.com", "password": "long enough"}

    for body in (short, bad_email, no_name):
        assert anon_client.post("/api/auth/signup", json=body).status_code == 422, body


def test_sign_out_then_sign_in_again(anon_client):
    sign_up(anon_client)

    assert anon_client.post("/api/auth/signout").status_code == 204
    assert anon_client.get("/api/auth/me").status_code == 401

    response = anon_client.post("/api/auth/signin", json={"email": "JANE@example.com", "password": "correct horse"})
    assert response.status_code == 200
    assert anon_client.get("/api/auth/me").json()["email"] == "jane@example.com"


def test_sign_out_invalidates_the_old_token(anon_client):
    sign_up(anon_client)
    token = anon_client.cookies.get("prelegal_session")
    anon_client.post("/api/auth/signout")

    anon_client.cookies.set("prelegal_session", token)

    assert anon_client.get("/api/auth/me").status_code == 401


def test_sign_in_with_wrong_password_or_unknown_email_is_401(anon_client):
    sign_up(anon_client)
    anon_client.post("/api/auth/signout")

    wrong = anon_client.post("/api/auth/signin", json={"email": "jane@example.com", "password": "nope nope"})
    unknown = anon_client.post("/api/auth/signin", json={"email": "who@example.com", "password": "nope nope"})

    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json()["detail"] == unknown.json()["detail"]


def test_chat_requires_sign_in(anon_client):
    response = anon_client.post("/api/chat", json={"messages": [{"role": "user", "content": "hi"}]})

    assert response.status_code == 401


def test_db_writes_commit_before_the_response_is_sent():
    # A request-scoped yield dependency commits only after the response has gone out, so a
    # client's next request (e.g. /me straight after sign-up) could miss the new session.
    from typing import get_args

    from prelegal_backend.auth import Db

    assert get_args(Db)[1].scope == "function"


def test_expired_sessions_are_rejected(anon_client, tmp_path):
    import sqlite3

    sign_up(anon_client)
    with sqlite3.connect(tmp_path / "db.sqlite") as conn:
        conn.execute("UPDATE sessions SET created_at = datetime('now', '-8 days')")

    assert anon_client.get("/api/auth/me").status_code == 401


def test_session_cookie_expires_with_the_session(anon_client):
    response = anon_client.post(
        "/api/auth/signup", json={"name": "Jane", "email": "jane@example.com", "password": "correct horse"}
    )

    assert f"max-age={7 * 24 * 3600}" in response.headers["set-cookie"].lower()


def test_sign_in_checks_a_password_even_for_unknown_emails(anon_client, monkeypatch):
    # So an unknown email takes as long to reject as a wrong password.
    from prelegal_backend import auth

    checked = []
    real = auth.verify_password
    monkeypatch.setattr(auth, "verify_password", lambda pw, stored: checked.append(pw) or real(pw, stored))

    anon_client.post("/api/auth/signin", json={"email": "who@example.com", "password": "guess guess"})

    assert checked == ["guess guess"]


def test_sign_in_rejects_oversized_passwords(anon_client):
    response = anon_client.post("/api/auth/signin", json={"email": "jane@example.com", "password": "x" * 201})

    assert response.status_code == 422
