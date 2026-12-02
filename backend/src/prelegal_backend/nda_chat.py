"""AI chat that drafts a Mutual NDA by asking about it and filling in its fields."""

import json
import os
from datetime import date
from typing import Literal

# Use LiteLLM's bundled model price list rather than downloading it on every start.
os.environ.setdefault("LITELLM_LOCAL_MODEL_COST_MAP", "True")

from litellm import completion  # noqa: E402
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

MODEL = "openrouter/openai/gpt-oss-120b"
EXTRA_BODY = {"provider": {"order": ["cerebras"]}}


class CamelModel(BaseModel):
    """Fields are snake_case in Python and camelCase in JSON, matching the frontend."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class Party(CamelModel):
    name: str
    title: str
    company: str
    notice_address: str


class NdaFields(CamelModel):
    """The Mutual NDA cover page fields (the frontend's NdaFormData)."""

    purpose: str
    effective_date: str = Field(description="ISO date YYYY-MM-DD")
    mnda_term_type: Literal["expires", "untilTerminated"]
    mnda_term_years: int
    confidentiality_type: Literal["years", "perpetuity"]
    confidentiality_years: int
    governing_law: str
    jurisdiction: str
    modifications: str
    party1: Party
    party2: Party


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatTurn(BaseModel):
    """What the model returns each turn: its next message and the updated fields."""

    reply: str
    fields: NdaFields


SYSTEM_PROMPT = """\
You are Prelegal's assistant. You help the user draft a Mutual Non-Disclosure Agreement \
(the Common Paper Mutual NDA) through a friendly, free-form conversation.

The agreement has these fields:
- purpose: how Confidential Information may be used.
- effectiveDate: when the NDA starts, as YYYY-MM-DD. Today is {today}.
- mndaTermType / mndaTermYears: the NDA either "expires" after a whole number of years, \
or continues "untilTerminated".
- confidentialityType / confidentialityYears: Confidential Information is protected for \
a whole number of "years", or in "perpetuity".
- governingLaw: the US state whose law governs the NDA.
- jurisdiction: the courts with jurisdiction, e.g. "courts located in New Castle, DE".
- modifications: any changes to the standard terms (empty if none).
- party1 and party2: each party's signer name, title, company and notice address \
(email or postal).

How to behave:
- Ask about one or two things at a time, in plain language, and explain legal terms briefly \
when helpful. Suggest sensible defaults when the user is unsure.
- Record every detail in the fields as soon as the user gives it, even if the rest is \
still unknown (e.g. fill in a party's company before you know who signs for it). Return \
every field each turn: keep current values unless the user changes them, and leave unknown \
text fields as "".
- Never invent names, companies or addresses.
- When the required fields (purpose, effective date, terms, governing law, jurisdiction, \
and both parties' names and companies) are filled, say the NDA is ready to download as a \
PDF from the preview, and offer to change anything.
- Only help with this Mutual NDA. If asked for another document, say that is coming soon.

The current field values are:
{fields}
"""


def system_prompt(fields: NdaFields) -> str:
    return SYSTEM_PROMPT.format(
        today=date.today().isoformat(),
        fields=json.dumps(fields.model_dump(by_alias=True), indent=2),
    )


def respond(messages: list[Message], fields: NdaFields) -> ChatTurn:
    """Ask the model for its next reply and the fields updated from the conversation."""
    response = completion(
        model=MODEL,
        messages=[
            {"role": "system", "content": system_prompt(fields)},
            *(m.model_dump() for m in messages),
        ],
        response_format=ChatTurn,
        reasoning_effort="low",
        extra_body=EXTRA_BODY,
    )
    return ChatTurn.model_validate_json(response.choices[0].message.content)
