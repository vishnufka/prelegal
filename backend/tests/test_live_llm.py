"""Opt-in check against the real model: uv run pytest -m live"""

import os

import pytest

from prelegal_backend import main  # noqa: F401  (loads .env)
from prelegal_backend.nda_chat import Message, NdaFields, respond

from .fixtures import FIELDS

pytestmark = [
    pytest.mark.live,
    pytest.mark.skipif(not os.environ.get("OPENROUTER_API_KEY"), reason="OPENROUTER_API_KEY not set"),
]


def test_real_model_fills_fields_from_the_conversation():
    fields = NdaFields.model_validate({**FIELDS, "purpose": "", "effectiveDate": ""})

    turn = respond(
        [
            Message(
                role="user",
                content="An NDA between Acme Corp (signed by Jane Doe, CEO) and Globex Inc, "
                "under Delaware law, lasting 2 years.",
            )
        ],
        fields,
    )

    assert turn.reply.strip()
    assert "acme" in turn.fields.party1.company.lower()
    assert "globex" in turn.fields.party2.company.lower()
    assert turn.fields.party1.name == "Jane Doe"
    assert "delaware" in turn.fields.governing_law.lower()
    assert turn.fields.mnda_term_years == 2


def test_real_model_records_companies_before_signers_are_known():
    # Regression: the model used to wait for a signer before recording a party's company.
    turn = respond(
        [Message(role="user", content="NDA between Acme Corp and Globex, California law")],
        NdaFields.model_validate(FIELDS),
    )

    companies = (turn.fields.party1.company + turn.fields.party2.company).lower()
    assert "acme" in companies and "globex" in companies
    assert "california" in turn.fields.governing_law.lower()


def chat(text, document_id=None, fields=None):
    from prelegal_backend.doc_chat import ChatRequest, respond as doc_respond

    return doc_respond(
        ChatRequest(document_id=document_id, messages=[{"role": "user", "content": text}], fields=fields)
    )


def test_real_model_picks_a_listed_document_and_starts_filling_it():
    response = chat("I need a pilot agreement between Acme Corp (customer) and Globex (provider).")

    assert response.document_id == "pilot-agreement"
    companies = {p["company"].lower() for p in response.fields["parties"].values()}
    assert any("acme" in c for c in companies) and any("globex" in c for c in companies)


def test_real_model_offers_an_alternative_for_unsupported_documents():
    response = chat("Can you draft an employment contract for a new engineer?")

    assert response.document_id is None
    assert response.reply.strip()


@pytest.mark.parametrize(
    "text, document_id, roles",
    [
        (
            "We're Brightloop, a SaaS vendor. Our customer Northwind wants to try our product in a pilot first.",
            "pilot-agreement",
            {"Provider": "brightloop", "Customer": "northwind"},
        ),
        (
            "I need a partnership agreement between my company Lumen and our reseller partner Orbit.",
            "partnership-agreement",
            {"Company": "lumen", "Partner": "orbit"},
        ),
    ],
)
def test_real_model_records_each_company_in_its_role_on_the_first_turn(text, document_id, roles):
    # Regression (PL-10): the first turn used to echo blank party fields back.
    response = chat(text)

    assert response.document_id == document_id
    for role, company in roles.items():
        assert company in response.fields["parties"][role]["company"].lower()
