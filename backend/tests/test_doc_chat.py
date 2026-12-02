import json
from types import SimpleNamespace

import pytest
from prelegal_backend import doc_chat, llm
from prelegal_backend.doc_chat import ChatRequest, InvalidFields, empty_fields, fields_model
from prelegal_backend.documents import NDA_ID, get_document

from .fixtures import FIELDS

PILOT = get_document("pilot-agreement")


def fake_llm(monkeypatch, **answers):
    """Patch the LLM to answer by schema name, e.g. SelectTurn={...}; records calls."""
    calls = []

    def completion(**kwargs):
        name = kwargs["response_format"].__name__
        calls.append((name, kwargs))
        content = json.dumps(answers[name])
        return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=content))])

    monkeypatch.setattr(llm, "completion", completion)
    return calls


def pilot_fields(**terms):
    fields = empty_fields(PILOT)
    fields["terms"].update(terms)
    return fields


def request(document_id=None, fields=None, text="hi"):
    return ChatRequest(
        document_id=document_id, messages=[{"role": "user", "content": text}], fields=fields
    )


def test_fields_model_has_exact_party_and_term_keys():
    schema = fields_model(PILOT).model_json_schema()

    assert set(schema["$defs"]["Parties"]["properties"]) == {"Customer", "Provider"}
    assert set(schema["$defs"]["Terms"]["properties"]) == set(PILOT.terms)
    assert empty_fields(PILOT)["parties"]["Customer"] == {
        "name": "",
        "title": "",
        "company": "",
        "noticeAddress": "",
    }


def test_selection_without_a_match_just_replies(monkeypatch):
    calls = fake_llm(
        monkeypatch,
        SelectTurn={"reply": "We can't draft employment contracts. Closest is ...", "documentId": None},
    )

    response = doc_chat.respond(request(text="I need an employment contract"))

    assert response.document_id is None and response.fields is None
    assert response.reply.startswith("We can't draft employment contracts")
    (name, call), = calls
    system = call["messages"][0]["content"]
    assert "pilot-agreement" in system and "Pilot Agreement" in system
    assert "closest" in system.lower()


def test_selection_then_fills_the_chosen_document_in_the_same_turn(monkeypatch):
    calls = fake_llm(
        monkeypatch,
        SelectTurn={"reply": "A Pilot Agreement fits.", "documentId": "pilot-agreement"},
        DocExtract={"fields": pilot_fields(**{"Governing Law": "Delaware"})},
        DocReply={"reply": "Great, a Pilot Agreement. How long should the pilot run?"},
    )

    response = doc_chat.respond(request(text="A pilot with Acme under Delaware law"))

    assert [name for name, _ in calls] == ["SelectTurn", "DocExtract", "DocReply"]
    assert response.document_id == "pilot-agreement"
    assert response.reply == "Great, a Pilot Agreement. How long should the pilot run?"
    assert response.fields["terms"]["Governing Law"] == "Delaware"
    extract_system = calls[1][1]["messages"][0]["content"]
    assert "Pilot Agreement" in extract_system and "Pilot Period" in extract_system


def test_generic_document_extracts_fields_then_replies_with_them(monkeypatch):
    current = pilot_fields(**{"Pilot Period": "90 days"})
    extracted = pilot_fields(**{"Pilot Period": "90 days", "Governing Law": "Delaware"})
    calls = fake_llm(
        monkeypatch,
        DocExtract={"fields": extracted},
        DocReply={"reply": "Noted Delaware."},
    )

    response = doc_chat.respond(request("pilot-agreement", current, text="Delaware law"))

    (extract_name, extract), (reply_name, reply) = calls
    assert (extract_name, reply_name) == ("DocExtract", "DocReply")
    # Extraction sees the current fields and reasons harder; the reply sees the extracted ones.
    assert '"Pilot Period": "90 days"' in extract["messages"][0]["content"]
    assert extract["reasoning_effort"] == "medium"
    assert '"Governing Law": "Delaware"' in reply["messages"][0]["content"]
    assert reply["reasoning_effort"] == "low"
    assert extract["messages"][1:] == reply["messages"][1:]
    assert response.reply == "Noted Delaware."
    assert response.fields == extracted


def test_nda_uses_the_nda_chat(monkeypatch):
    calls = fake_llm(monkeypatch, ChatTurn={"reply": "Who is party 2?", "fields": FIELDS})

    response = doc_chat.respond(request(NDA_ID, FIELDS))

    assert [name for name, _ in calls] == ["ChatTurn"]
    assert response.document_id == NDA_ID
    assert response.fields == FIELDS


def test_selecting_the_nda_starts_from_default_nda_fields(monkeypatch):
    calls = fake_llm(
        monkeypatch,
        SelectTurn={"reply": "An NDA it is.", "documentId": NDA_ID},
        ChatTurn={"reply": "Who are the parties?", "fields": FIELDS},
    )

    doc_chat.respond(request(text="I need an NDA"))

    nda_system = calls[1][1]["messages"][0]["content"]
    assert "Evaluating whether to enter into a business relationship" in nda_system


def test_unknown_document_raises_key_error():
    with pytest.raises(KeyError):
        doc_chat.respond(request("employment-contract", {}))


def test_fields_for_the_wrong_document_are_rejected():
    with pytest.raises(InvalidFields):
        doc_chat.respond(request("pilot-agreement", FIELDS))
