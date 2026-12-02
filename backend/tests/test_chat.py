import json
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from prelegal_backend import nda_chat
from prelegal_backend.main import create_app
from prelegal_backend.nda_chat import ChatTurn, Message, NdaFields

from .fixtures import EMPTY_PARTY, FIELDS



def fake_completion(reply="Got it. Who is the second party?", **field_changes):
    """A stand-in for litellm.completion that records its calls."""
    calls = []
    content = json.dumps({"reply": reply, "fields": {**FIELDS, **field_changes}})

    def completion(**kwargs):
        calls.append(kwargs)
        return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=content))])

    completion.calls = calls
    return completion


@pytest.fixture
def client(tmp_path):
    app = create_app(database_path=tmp_path / "db.sqlite", static_dir=tmp_path / "none")
    with TestClient(app) as c:
        yield c


def test_respond_uses_cerebras_structured_outputs(monkeypatch):
    completion = fake_completion(governingLaw="Delaware")
    monkeypatch.setattr(nda_chat, "completion", completion)

    turn = nda_chat.respond(
        [Message(role="user", content="Delaware law please")], NdaFields.model_validate(FIELDS)
    )

    assert turn.reply == "Got it. Who is the second party?"
    assert turn.fields.governing_law == "Delaware"
    (call,) = completion.calls
    assert call["model"] == "openrouter/openai/gpt-oss-120b"
    assert call["extra_body"] == {"provider": {"order": ["cerebras"]}}
    assert call["response_format"] is ChatTurn


def test_prompt_includes_current_fields_and_history(monkeypatch):
    completion = fake_completion()
    monkeypatch.setattr(nda_chat, "completion", completion)
    fields = NdaFields.model_validate({**FIELDS, "governingLaw": "Oregon"})

    nda_chat.respond(
        [
            Message(role="assistant", content="Hi! Who are the parties?"),
            Message(role="user", content="Acme and Globex"),
        ],
        fields,
    )

    system, *history = completion.calls[0]["messages"]
    assert system["role"] == "system"
    assert '"governingLaw": "Oregon"' in system["content"]
    assert "Mutual" in system["content"]
    assert history == [
        {"role": "assistant", "content": "Hi! Who are the parties?"},
        {"role": "user", "content": "Acme and Globex"},
    ]


def test_chat_endpoint_returns_reply_and_fields(client, monkeypatch):
    monkeypatch.setattr(
        nda_chat, "completion", fake_completion(party1={**EMPTY_PARTY, "company": "Acme"})
    )

    response = client.post(
        "/api/chat",
        json={"messages": [{"role": "user", "content": "We are Acme"}], "fields": FIELDS},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["reply"] == "Got it. Who is the second party?"
    assert body["fields"]["party1"]["company"] == "Acme"
    # camelCase on the wire, matching the frontend's NdaFormData.
    assert set(body["fields"]) == set(FIELDS)


def test_chat_endpoint_reports_llm_failure_as_502(client, monkeypatch):
    def broken(**kwargs):
        raise RuntimeError("upstream down")

    monkeypatch.setattr(nda_chat, "completion", broken)

    response = client.post(
        "/api/chat", json={"messages": [{"role": "user", "content": "hi"}], "fields": FIELDS}
    )

    assert response.status_code == 502
    assert "AI" in response.json()["detail"]


def test_chat_endpoint_rejects_invalid_fields(client):
    response = client.post(
        "/api/chat",
        json={
            "messages": [{"role": "user", "content": "hi"}],
            "fields": {**FIELDS, "mndaTermType": "forever"},
        },
    )

    assert response.status_code == 422


def test_chat_endpoint_requires_a_message(client):
    response = client.post("/api/chat", json={"messages": [], "fields": FIELDS})

    assert response.status_code == 422
