"""Sign up, sign in and sessions: an opaque token in an HttpOnly cookie, stored in SQLite."""

import hashlib
import hmac
import re
import secrets
import sqlite3
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from pydantic import BaseModel, Field, field_validator

from .db import connection

COOKIE = "prelegal_session"
EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
SESSION_DAYS = 7
# scrypt work factors (n=2**14, r=8, p=1): OWASP's recommended minimum.
SCRYPT = {"n": 2**14, "r": 8, "p": 1}

# scope="function" commits before the response is sent, so the client's next request sees the write.
Db = Annotated[sqlite3.Connection, Depends(connection, scope="function")]


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, **SCRYPT)
    return f"scrypt${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    _, salt, digest = stored.split("$")
    candidate = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), **SCRYPT)
    return hmac.compare_digest(candidate.hex(), digest)


# Compared against when the email is unknown; matches no password anyone can type.
DUMMY_HASH = hash_password(secrets.token_urlsafe(32))


class User(BaseModel):
    id: int = Field(exclude=True)
    name: str
    email: str


class SignIn(BaseModel):
    email: str
    password: str = Field(max_length=200)

    @field_validator("email")
    @classmethod
    def normalise_email(cls, email: str) -> str:
        return email.strip().lower()


class SignUp(SignIn):
    name: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=8, max_length=200)

    @field_validator("name")
    @classmethod
    def strip_name(cls, name: str) -> str:
        return name.strip()

    @field_validator("email")
    @classmethod
    def valid_email(cls, email: str) -> str:
        if not EMAIL.match(email):
            raise ValueError("Enter a valid email address.")
        return email


def _start_session(db: sqlite3.Connection, response: Response, user_id: int) -> None:
    token = secrets.token_urlsafe(32)
    db.execute("DELETE FROM sessions WHERE created_at <= datetime('now', ?)", (f"-{SESSION_DAYS} days",))
    db.execute("INSERT INTO sessions (token, user_id) VALUES (?, ?)", (token, user_id))
    max_age = SESSION_DAYS * 24 * 3600
    response.set_cookie(COOKIE, token, max_age=max_age, httponly=True, samesite="lax", path="/")


def current_user(db: Db, token: Annotated[str | None, Cookie(alias=COOKIE)] = None) -> User:
    """FastAPI dependency: the signed-in user, or 401."""
    row = token and db.execute(
        "SELECT users.id, name, email FROM sessions JOIN users ON users.id = user_id"
        " WHERE token = ? AND sessions.created_at > datetime('now', ?)",
        (token, f"-{SESSION_DAYS} days"),
    ).fetchone()
    if not row:
        raise HTTPException(401, "Please sign in.")
    return User(**row)


CurrentUser = Annotated[User, Depends(current_user)]
router = APIRouter(prefix="/auth")


@router.post("/signup", status_code=201)
def sign_up(body: SignUp, db: Db, response: Response) -> User:
    if not body.name:
        raise HTTPException(422, "Enter your name.")
    try:
        cursor = db.execute(
            "INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)",
            (body.email, body.name, hash_password(body.password)),
        )
    except sqlite3.IntegrityError:
        raise HTTPException(409, "An account with this email already exists. Sign in instead.") from None
    _start_session(db, response, cursor.lastrowid)
    return User(id=cursor.lastrowid, name=body.name, email=body.email)


@router.post("/signin")
def sign_in(body: SignIn, db: Db, response: Response) -> User:
    row = db.execute("SELECT id, name, email, password_hash FROM users WHERE email = ?", (body.email,)).fetchone()
    # Check a password even for an unknown email, so both failures take the same time.
    if not verify_password(body.password, row["password_hash"] if row else DUMMY_HASH) or not row:
        raise HTTPException(401, "That email and password don’t match an account.")
    _start_session(db, response, row["id"])
    return User(id=row["id"], name=row["name"], email=row["email"])


@router.post("/signout", status_code=204)
def sign_out(db: Db, response: Response, token: Annotated[str | None, Cookie(alias=COOKIE)] = None) -> None:
    if token:
        db.execute("DELETE FROM sessions WHERE token = ?", (token,))
    response.delete_cookie(COOKIE, path="/")


@router.get("/me")
def me(user: CurrentUser) -> User:
    return user
