"""Is a dedicated extraction call reliable at recording parties on the first turn?"""
import json
from concurrent.futures import ThreadPoolExecutor

from pydantic import create_model

import prelegal_backend.main  # noqa: F401
from prelegal_backend import llm
from prelegal_backend.doc_chat import empty_fields, fields_model
from prelegal_backend.documents import get_document
from prelegal_backend.llm import Message

ns = {}
exec(open(__file__.replace("compare_extract.py", "compare_roles.py")).read().split("def trial(")[0], ns)
CASES = ns["CASES"]

EXTRACT = """\
Record what the user has told you about their {name} into its fields.
Parties: {parties}. Each has the signer's name and title, the company, and a notice address.
Work out which party is which from how the user describes themselves and the other side (the business \
supplying the product or service is the Provider; the one buying or receiving it is the Customer).
Fill in every detail given anywhere in the conversation, even if the rest of that party or term is unknown \
(e.g. a company without its signer). Keep the current values unless the user changed them. Leave values \
that haven't been given as "". Never invent anything.

Current values:
{fields}
"""


def trial(case):
    text, doc_id, want = case
    doc = get_document(doc_id)
    model = fields_model(doc)
    result = create_model("Extracted", fields=(model, ...))
    system = EXTRACT.format(name=doc.name, parties=", ".join(doc.parties),
                            fields=json.dumps(empty_fields(doc), indent=2))
    try:
        out = llm.structured(system, [Message(role="user", content=text)], result)
    except Exception as e:
        return f"error {type(e).__name__}"
    got = {r: p.company.lower() for r, p in zip(doc.parties, out.fields.parties.__dict__.values())}
    bad = [f"{r}={got.get(r)!r}" for r, name in want.items() if name not in got.get(r, "")]
    return "pass" if not bad else "roles " + ",".join(bad)


for case in CASES:
    with ThreadPoolExecutor(10) as pool:
        results = list(pool.map(trial, [case] * 10))
    print(f"  {case[1]:22} {results.count('pass')}/10 pass  {sorted({r for r in results if r != 'pass'})}")
