import json
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from prelegal_backend import llm, nda_chat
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
    monkeypatch.setattr(llm, "completion", completion)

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
    monkeypatch.setattr(llm, "completion", completion)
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
        llm, "completion", fake_completion(party1={**EMPTY_PARTY, "company": "Acme"})
    )

    response = client.post(
        "/api/chat",
        json={"documentId": "mutual-nda", "messages": [{"role": "user", "content": "We are Acme"}], "fields": FIELDS},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["reply"] == "Got it. Who is the second party?"
    assert body["fields"]["party1"]["company"] == "Acme"
    # camelCase on the wire, matching the frontend's NdaFormData.
    assert set(body["fields"]) == set(FIELDS)
    assert body["documentId"] == "mutual-nda"


def test_chat_endpoint_reports_llm_failure_as_502(client, monkeypatch):
    def broken(**kwargs):
        raise RuntimeError("upstream down")

    monkeypatch.setattr(llm, "completion", broken)

    response = client.post(
        "/api/chat", json={"documentId": "mutual-nda", "messages": [{"role": "user", "content": "hi"}], "fields": FIELDS}
    )

    assert response.status_code == 502
    assert "AI" in response.json()["detail"]


def test_chat_endpoint_rejects_invalid_fields(client):
    response = client.post(
        "/api/chat",
        json={
            "documentId": "mutual-nda",
            "messages": [{"role": "user", "content": "hi"}],
            "fields": {**FIELDS, "mndaTermType": "forever"},
        },
    )

    assert response.status_code == 422


def test_chat_endpoint_requires_a_message(client):
    response = client.post("/api/chat", json={"documentId": "mutual-nda", "messages": [], "fields": FIELDS})

    assert response.status_code == 422


def test_chat_endpoint_404s_for_unknown_document(client):
    response = client.post(
        "/api/chat",
        json={"documentId": "nope", "messages": [{"role": "user", "content": "hi"}], "fields": {}},
    )

    assert response.status_code == 404


def test_documents_endpoints(client):
    docs = client.get("/api/documents").json()
    assert len(docs) == 11
    assert {"id", "name", "description"} == set(docs[0])

    pilot = client.get("/api/documents/pilot-agreement").json()
    assert pilot["parties"] == ["Customer", "Provider"]
    assert "Pilot Period" in pilot["terms"]
    assert pilot["template"].startswith("# Pilot Agreement")

    assert client.get("/api/documents/nope").status_code == 404


def test_chat_endpoint_rejects_fields_for_the_wrong_document(client):
    response = client.post(
        "/api/chat",
        json={"documentId": "pilot-agreement", "messages": [{"role": "user", "content": "hi"}], "fields": FIELDS},
    )

    assert response.status_code == 422


def test_chat_endpoint_reports_an_invalid_llm_answer_as_502(client, monkeypatch):
    monkeypatch.setattr(llm, "completion", fake_completion())
    # The fake answers with NDA fields, which don't fit the pilot agreement's schema.

    response = client.post(
        "/api/chat",
        json={"documentId": "pilot-agreement", "messages": [{"role": "user", "content": "hi"}], "fields": None},
    )

    assert response.status_code == 502
