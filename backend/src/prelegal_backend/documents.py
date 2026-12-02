"""The catalog of supported documents and the fill-in fields derived from their templates."""

import json
import os
import re
from dataclasses import dataclass, field
from functools import cache
from pathlib import Path

# catalog.json and templates/ live at the repo root (copied to /app in Docker).
DATA_DIR = Path(os.environ.get("DATA_DIR", Path(__file__).resolve().parents[3]))

# The Mutual NDA has bespoke fields and rendering; its two catalog entries are one document.
NDA_ID = "mutual-nda"  # Also in frontend/src/components/DocumentWorkspace.tsx.
NDA_FILES = {"Mutual-NDA.md", "Mutual-NDA-coverpage.md"}
NDA_NAME = "Mutual Non-Disclosure Agreement"

PARTY_ROLES = {"Customer", "Provider", "Partner", "Company"}
# Every party already has a notice address, so the term isn't asked for separately.
PARTY_DETAIL_TERMS = {"Notice Address"}

# A defined term that Common Paper links to the cover page, order form, key terms, etc.
LINKED_TERM = re.compile(
    r'<span class="(?:coverpage|keyterms|orderform|sow|businessterms)_link"[^>]*>([^<]+)</span>'
)
POSSESSIVE = re.compile(r"[’']s$")


@dataclass
class Document:
    id: str
    name: str
    description: str


@dataclass
class DocumentDetail(Document):
    parties: list[str] = field(default_factory=list)
    terms: list[str] = field(default_factory=list)
    template: str = ""


def derive_fields(markdown: str) -> tuple[list[str], list[str]]:
    """Party roles and other linked terms in order of first use, without possessives or plurals."""
    names = list(dict.fromkeys(POSSESSIVE.sub("", m.strip()) for m in LINKED_TERM.findall(markdown)))
    singular = set(names)
    names = [n for n in names if not (n.endswith("s") and n[:-1] in singular)]
    parties = [n for n in names if n in PARTY_ROLES]
    terms = [n for n in names if n not in PARTY_ROLES and n not in PARTY_DETAIL_TERMS]
    return parties, terms


def _id(filename: str) -> str:
    return NDA_ID if filename in NDA_FILES else filename.removesuffix(".md").lower()


@cache
def _catalog() -> dict[str, tuple[Document, str]]:
    """Documents by id, with each one's template filename ("" for the NDA)."""
    entries = json.loads((DATA_DIR / "catalog.json").read_text())["templates"]
    docs: dict[str, tuple[Document, str]] = {}
    for entry in entries:
        doc_id = _id(entry["filename"])
        if doc_id == NDA_ID:
            if NDA_ID not in docs:
                description = next(e["description"] for e in entries if e["filename"] == "Mutual-NDA.md")
                docs[NDA_ID] = (Document(NDA_ID, NDA_NAME, description), "")
        else:
            docs[doc_id] = (Document(doc_id, entry["name"], entry["description"]), entry["filename"])
    return docs


def list_documents() -> list[Document]:
    return [doc for doc, _ in _catalog().values()]


def get_document(doc_id: str) -> DocumentDetail:
    """Raises KeyError for an unknown id."""
    doc, filename = _catalog()[doc_id]
    if not filename:
        return DocumentDetail(doc.id, doc.name, doc.description)
    template = (DATA_DIR / "templates" / filename).read_text()
    parties, terms = derive_fields(template)
    return DocumentDetail(doc.id, doc.name, doc.description, parties, terms, template)
