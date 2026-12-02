"""AI chat that finds the right document for the user, then guides them through filling it in."""

import json
from datetime import date
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError, create_model

from . import nda_chat
from .documents import NDA_ID, DocumentDetail, get_document, list_documents
from .llm import Message, structured
from .nda_chat import CamelModel, Party

SELECT_PROMPT = """\
You are Prelegal's assistant. Prelegal drafts legal agreements from these Common Paper \
standard templates (id: name — description):
{catalog}

Find out which document the user needs, asking a short question if it is unclear.
- When one of the documents fits, set documentId to its id and briefly confirm the choice.
- If the user wants a document Prelegal can't generate, say so plainly, then offer the \
closest document from the list and explain in a sentence why it is the closest, and ask whether they would like to use it. Set \
documentId only once the user accepts it. If even the closest document is a poor fit, \
say so honestly rather than overselling it.
- Otherwise leave documentId null.
"""

EXTRACT_PROMPT = """\
Record what the user has told you about their {name} into its fields.
Parties: {parties}. Each has the signer's name and title, the company, and a notice address \
(email or postal). Work out which party is which from how the user describes themselves and \
the other side (e.g. the business supplying the product or service is the Provider; the one \
buying or receiving it is the Customer).
Terms: the key terms the agreement's standard terms refer to: {terms}.
Today is {today}.

Fill in every detail given anywhere in the conversation, even if the rest of that party or \
term is unknown (e.g. a company without its signer). Keep the current values unless the user \
changed them. Leave values that haven't been given as "". Never invent anything.

Current values:
{fields}
"""

FILL_PROMPT = """\
You are Prelegal's assistant. You are guiding the user through drafting a {name} \
({description}) in a friendly, free-form conversation. If the conversation so far was \
about choosing the document, confirm it in one sentence and ask the first questions.

Fields to fill:
- parties: {parties}. For each: the signer's name and title, the company, and a notice \
address (email or postal).
- terms: the key terms the agreement's standard terms refer to: {terms}.
Today is {today}.

How to behave:
- Ask about one or two things at a time, in plain language, and explain each term briefly \
when you ask about it. Suggest typical values when the user is unsure, and confirm them.
- Everything the user has said so far is already recorded in the fields below; ask only \
about what is still blank or needs confirming.
- Never invent names, companies or addresses.
- When every party's company is filled and the main terms are settled, say the document is \
ready to download as a PDF from the preview, and offer to change anything.
- If the user wants a different document, tell them to pick it in the document menu above \
the chat.

The current field values are:
{fields}
"""


class InvalidFields(ValueError):
    """The request's fields don't fit the document."""

    def __init__(self, error: ValidationError):
        super().__init__(str(error))
        self.errors = error.errors(include_url=False, include_context=False)


def _validate[M: BaseModel](model: type[M], fields: dict[str, Any]) -> M:
    try:
        return model.model_validate(fields)
    except ValidationError as error:
        raise InvalidFields(error) from None


class ChatRequest(CamelModel):
    document_id: str | None = None
    messages: list[Message] = Field(min_length=1)
    fields: dict[str, Any] | None = None


class ChatResponse(CamelModel):
    reply: str
    document_id: str | None
    fields: dict[str, Any] | None


def _model(name: str, keys: list[str], type_: type) -> type[BaseModel]:
    """A model with one required field per key, named exactly `key` in JSON."""
    fields = {f"f{i}": (type_, Field(alias=key)) for i, key in enumerate(keys)}
    return create_model(name, __config__=ConfigDict(populate_by_name=True), **fields)


def fields_model(doc: DocumentDetail) -> type[BaseModel]:
    """The fill-in fields of a generic document: {parties: {Role: Party}, terms: {Term: str}}."""
    return create_model(
        "DocFields",
        parties=(_model("Parties", doc.parties, Party), ...),
        terms=(_model("Terms", doc.terms, str), ...),
    )


def empty_fields(doc: DocumentDetail) -> dict[str, Any]:
    blank = {"name": "", "title": "", "company": "", "noticeAddress": ""}
    return {
        "parties": {role: dict(blank) for role in doc.parties},
        "terms": {term: "" for term in doc.terms},
    }


def _select(messages: list[Message]) -> tuple[str, str | None]:
    ids = [d.id for d in list_documents()]
    turn_model = create_model(
        "SelectTurn",
        __config__=ConfigDict(populate_by_name=True),
        reply=(str, ...),
        document_id=(Literal[tuple(ids)] | None, Field(alias="documentId")),
    )
    catalog = "\n".join(f"- {d.id}: {d.name} — {d.description}" for d in list_documents())
    turn = structured(SELECT_PROMPT.format(catalog=catalog), messages, turn_model)
    return turn.reply, turn.document_id


def _fill(doc: DocumentDetail, messages: list[Message], fields: dict[str, Any]) -> ChatResponse:
    """Record the user's details in a focused extraction call, then reply knowing them.

    One call doing both tended to echo blank fields back on the first turn (PL-10).
    """
    model = fields_model(doc)
    current = _validate(model, fields).model_dump(by_alias=True)
    prompt_args = dict(
        name=doc.name,
        description=doc.description,
        parties=", ".join(doc.parties),
        terms=", ".join(doc.terms),
        today=date.today().isoformat(),
    )

    extract_model = create_model("DocExtract", fields=(model, ...))
    extract_system = EXTRACT_PROMPT.format(**prompt_args, fields=json.dumps(current, indent=2))
    extracted = structured(extract_system, messages, extract_model, reasoning_effort="medium")
    updated = extracted.fields.model_dump(by_alias=True)

    reply_model = create_model("DocReply", reply=(str, ...))
    reply_system = FILL_PROMPT.format(**prompt_args, fields=json.dumps(updated, indent=2))
    turn = structured(reply_system, messages, reply_model)
    return ChatResponse(reply=turn.reply, document_id=doc.id, fields=updated)


def respond(request: ChatRequest) -> ChatResponse:
    """Raises KeyError for an unknown document and InvalidFields for fields that don't fit it."""
    doc_id, fields = request.document_id, request.fields
    if doc_id is None:
        reply, doc_id = _select(request.messages)
        if doc_id is None:
            return ChatResponse(reply=reply, document_id=None, fields=None)
        fields = None  # Start the chosen document from blank fields.

    if doc_id == NDA_ID:
        nda_fields = _validate(nda_chat.NdaFields, fields) if fields else nda_chat.default_fields()
        turn = nda_chat.respond(request.messages, nda_fields)
        return ChatResponse(reply=turn.reply, document_id=NDA_ID, fields=turn.fields.model_dump(by_alias=True))

    doc = get_document(doc_id)
    return _fill(doc, request.messages, fields or empty_fields(doc))
