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
