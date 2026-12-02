"""Measure how often the first turn picks the right document AND puts each company in the right role."""
from concurrent.futures import ThreadPoolExecutor

import prelegal_backend.main  # noqa: F401  (loads .env)
from prelegal_backend import doc_chat
from prelegal_backend.doc_chat import ChatRequest

N = 10
CASES = [
    ("I'm processing personal data for my customer Acme under GDPR, what do I need?",
     "dpa", {"Customer": "acme"}),
    ("We're Brightloop, a SaaS vendor. Our customer Northwind wants to try our product in a pilot first.",
     "pilot-agreement", {"Provider": "brightloop", "Customer": "northwind"}),
    ("I need a partnership agreement between my company Lumen and our reseller partner Orbit.",
     "partnership-agreement", {"Company": "lumen", "Partner": "orbit"}),
]
CURRENT = doc_chat.FILL_PROMPT
CONFIRM = ("If the conversation so far was \\\nabout choosing the document, confirm it in one sentence and ask the first questions.").replace("\\\n", "")
CONFIRM_LINE = " If the conversation so far was about choosing the document, confirm it in one sentence and ask the first questions."
flat = CURRENT  # FILL_PROMPT uses backslash line continuations, so it is already one line per paragraph.
assert CONFIRM_LINE in flat, "confirm line not found"
NO_CONFIRM = flat.replace(CONFIRM_LINE, "")
VALUES_OLD = "The current field values are:\n"
VALUES_NEW = ("The current field values are below. Blank means not recorded yet: fill in everything the "
              "user has already told you anywhere in the conversation, including their first message.\n")
assert VALUES_OLD in flat
BLANK_NOTE = NO_CONFIRM.replace(VALUES_OLD, VALUES_NEW)
ANCHOR = "- Never invent names, companies or addresses.\n"
RULE = ("- Work out which party is which from how the user describes themselves and the other side "
        "(e.g. the business supplying the product or service is the Provider, the one buying or "
        "receiving it is the Customer). Record each company in its role straight away, and ask only "
        "if the roles are genuinely unclear.\n")
BOTH = BLANK_NOTE.replace(ANCHOR, RULE + ANCHOR)
VARIANTS = [("no-confirm", NO_CONFIRM), ("+blank-note", BLANK_NOTE), ("+blank+roles", BOTH)]


def trial(case):
    text, want_doc, want_roles = case
    try:
        r = doc_chat.respond(ChatRequest(messages=[{"role": "user", "content": text}]))
    except Exception as e:
        return f"error {type(e).__name__}"
    if r.document_id != want_doc:
        return f"doc={r.document_id}"
    got = {role: r.fields["parties"][role]["company"].lower() for role in r.fields["parties"]}
    bad = [f"{role}={got.get(role)!r}" for role, name in want_roles.items() if name not in got.get(role, "")]
    return "pass" if not bad else "roles " + ",".join(bad)


for name, prompt in VARIANTS:
    doc_chat.FILL_PROMPT = prompt
    print(f"--- {name}")
    for case in CASES:
        with ThreadPoolExecutor(N) as pool:
            results = list(pool.map(trial, [case] * N))
        fails = sorted({r for r in results if r != "pass"})
        print(f"  {case[1]:22} {results.count('pass')}/{N} pass  {fails}")
