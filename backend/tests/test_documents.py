import pytest

from prelegal_backend.documents import NDA_ID, derive_fields, get_document, list_documents


def test_catalog_lists_eleven_documents_with_nda_once():
    docs = list_documents()

    assert len(docs) == 11
    ids = [d.id for d in docs]
    assert ids.count(NDA_ID) == 1
    assert "pilot-agreement" in ids
    nda = next(d for d in docs if d.id == NDA_ID)
    assert nda.name == "Mutual Non-Disclosure Agreement"
    assert all(d.description for d in docs)


def test_derive_fields_splits_parties_from_terms_and_dedupes():
    markdown = (
        '<span class="orderform_link">Customer</span> and <span class="orderform_link">Provider</span> '
        'agree. <span class="orderform_link">Customer\'s</span> <span class="keyterms_link">Pilot Period</span>, '
        '<span class="coverpage_link">Covered Claim</span>, <span class="coverpage_link">Covered Claims</span>, '
        '<span class="orderform_link" id="3.2.a">Uptime Credit</span> and <span class="header_3">Not a term.</span>'
    )

    parties, terms = derive_fields(markdown)

    assert parties == ["Customer", "Provider"]
    assert terms == ["Pilot Period", "Covered Claim", "Uptime Credit"]


def test_notice_address_belongs_to_parties_not_terms():
    _, terms = derive_fields('<span class="orderform_link">Notice Address</span>')

    assert terms == []


def test_derive_fields_handles_curly_possessive():
    parties, terms = derive_fields('<span class="coverpage_link">Customer’s</span>')

    assert parties == ["Customer"]
    assert terms == []


@pytest.mark.parametrize("doc", [d for d in list_documents() if d.id != NDA_ID], ids=lambda d: d.id)
def test_every_template_has_parties_and_terms(doc):
    detail = get_document(doc.id)

    assert len(detail.parties) == 2, detail.parties
    assert detail.terms
    assert detail.template.startswith("# ")


def test_pilot_agreement_fields():
    detail = get_document("pilot-agreement")

    assert detail.parties == ["Customer", "Provider"]
    assert set(detail.terms) == {
        "Pilot Period",
        "Effective Date",
        "Chosen Courts",
        "Governing Law",
        "General Cap Amount",
    }


def test_nda_detail_has_no_generic_fields():
    detail = get_document(NDA_ID)

    assert detail.parties == [] and detail.terms == [] and detail.template == ""


def test_unknown_document_raises_key_error():
    with pytest.raises(KeyError):
        get_document("employment-contract")
