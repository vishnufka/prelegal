"""Run one chat message N times with the current and tweaked system prompts; count field fills."""
import sys
from concurrent.futures import ThreadPoolExecutor

import prelegal_backend.main  # noqa: F401  (loads .env)
from prelegal_backend import nda_chat
from prelegal_backend.nda_chat import Message, NdaFields

sys.path.insert(0, "tests")
from fixtures import FIELDS  # noqa: E402

N = 10
OLD_RULE = '- Fill fields from what the user tells you. Return every field each turn'
NEW_RULE = ('- Record every detail in the fields as soon as the user gives it, even if the rest is '
            "still unknown (e.g. fill in a party's company before you know who signs for it). "
            'Return every field each turn')
CURRENT = nda_chat.SYSTEM_PROMPT
assert OLD_RULE in CURRENT
TWEAKED = CURRENT.replace(OLD_RULE, NEW_RULE)

MESSAGES = [Message(role="user", content="NDA between Acme Corp and Globex, California law")]
FIELDS_IN = NdaFields.model_validate(FIELDS)


def trial(_):
    try:
        f = nda_chat.respond(MESSAGES, FIELDS_IN).fields
    except Exception as e:
        return f"error: {type(e).__name__}"
    ok = ("acme" in f.party1.company.lower() + f.party2.company.lower()
          and "globex" in f.party1.company.lower() + f.party2.company.lower())
    law = "california" in f.governing_law.lower()
    return "pass" if ok and law else f"companies={ok} law={law}"


for name, prompt in [("current", CURRENT), ("tweaked", TWEAKED)]:
    nda_chat.SYSTEM_PROMPT = prompt
    with ThreadPoolExecutor(N) as pool:
        results = list(pool.map(trial, range(N)))
    print(f"{name:8} {results.count('pass')}/{N} pass  {[r for r in results if r != 'pass']}")
