"""A signed-in user's saved documents ("drafts"), autosaved by the frontend as they work."""

import json
import sqlite3
from typing import Any

from fastapi import APIRouter, HTTPException, Response
from pydantic import Field, field_validator, model_validator

from .auth import CurrentUser, Db
from .db import now
from .documents import get_document
from .llm import Message
from .nda_chat import CamelModel

router = APIRouter(prefix="/drafts")
MAX_DRAFT_BYTES = 1_000_000  # Fields and conversation together; real drafts are a few KB.


class DraftIn(CamelModel):
    document_id: str
    title: str = Field(min_length=1, max_length=200)
    fields: dict[str, Any]
    messages: list[Message]

    @field_validator("document_id")
    @classmethod
    def known_document(cls, document_id: str) -> str:
        try:
            get_document(document_id)
        except KeyError:
            raise ValueError(f"Unknown document: {document_id}") from None
        return document_id

    @model_validator(mode="after")
    def not_too_large(self) -> "DraftIn":
        size = len(json.dumps(self.fields)) + sum(len(m.content) for m in self.messages)
        if size > MAX_DRAFT_BYTES:
            raise ValueError("This document is too large to save.")
        return self


class DraftSummary(CamelModel):
    id: int
    document_id: str
    document_name: str
    title: str
    created_at: str
    updated_at: str


class Draft(DraftSummary):
    fields: dict[str, Any]
    messages: list[Message]


def _summary(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "document_id": row["document_id"],
        "document_name": get_document(row["document_id"]).name,
        "title": row["title"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def _load(db: sqlite3.Connection, user_id: int, draft_id: int) -> Draft:
    row = db.execute("SELECT * FROM drafts WHERE id = ? AND user_id = ?", (draft_id, user_id)).fetchone()
    if not row:
        raise HTTPException(404, "Document not found.")
    return Draft(**_summary(row), fields=json.loads(row["fields"]), messages=json.loads(row["messages"]))


def _content(body: DraftIn) -> tuple[str, str, str, str]:
    messages = json.dumps([m.model_dump() for m in body.messages])
    return body.document_id, body.title, json.dumps(body.fields), messages


@router.get("", response_model_by_alias=True)
def list_drafts(user: CurrentUser, db: Db) -> list[DraftSummary]:
    rows = db.execute(
        "SELECT * FROM drafts WHERE user_id = ? ORDER BY updated_at DESC, id DESC", (user.id,)
    ).fetchall()
    return [DraftSummary(**_summary(row)) for row in rows]


@router.post("", status_code=201, response_model_by_alias=True)
def create_draft(body: DraftIn, user: CurrentUser, db: Db) -> Draft:
    stamp = now()
    cursor = db.execute(
        "INSERT INTO drafts (user_id, document_id, title, fields, messages, created_at, updated_at)"
        " VALUES (?, ?, ?, ?, ?, ?, ?)",
        (user.id, *_content(body), stamp, stamp),
    )
    return _load(db, user.id, cursor.lastrowid)


@router.get("/{draft_id}", response_model_by_alias=True)
def get_draft(draft_id: int, user: CurrentUser, db: Db) -> Draft:
    return _load(db, user.id, draft_id)


@router.put("/{draft_id}", response_model_by_alias=True)
def update_draft(draft_id: int, body: DraftIn, user: CurrentUser, db: Db) -> Draft:
    cursor = db.execute(
        "UPDATE drafts SET document_id = ?, title = ?, fields = ?, messages = ?, updated_at = ?"
        " WHERE id = ? AND user_id = ?",
        (*_content(body), now(), draft_id, user.id),
    )
    if cursor.rowcount == 0:
        raise HTTPException(404, "Document not found.")
    return _load(db, user.id, draft_id)


@router.delete("/{draft_id}", status_code=204)
def delete_draft(draft_id: int, user: CurrentUser, db: Db) -> Response:
    cursor = db.execute("DELETE FROM drafts WHERE id = ? AND user_id = ?", (draft_id, user.id))
    if cursor.rowcount == 0:
        raise HTTPException(404, "Document not found.")
    return Response(status_code=204)
