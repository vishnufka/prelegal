"""Does restoring the PL-7 example ("company before signer") fix first-turn filling?"""
from concurrent.futures import ThreadPoolExecutor

import prelegal_backend.main  # noqa: F401
from prelegal_backend import doc_chat

ns = {}
exec(open(__file__.replace("compare_example.py", "compare_roles.py")).read().split("for name, prompt in VARIANTS:")[0], ns)
CASES, trial, CURRENT, RULE, ANCHOR = ns["CASES"], ns["trial"], ns["CURRENT"], ns["RULE"], ns["ANCHOR"]

OLD = "even if the rest is still unknown. Return"
NEW = "even if the rest is still unknown (e.g. fill in a party's company before you know who signs for it). Return"
assert OLD in CURRENT
EXAMPLE = CURRENT.replace(OLD, NEW)
EXAMPLE_ROLES = EXAMPLE.replace(ANCHOR, RULE + ANCHOR)

for name, prompt in [("+example", EXAMPLE), ("+example+roles", EXAMPLE_ROLES)]:
    doc_chat.FILL_PROMPT = prompt
    print(f"--- {name}")
    for case in CASES:
        with ThreadPoolExecutor(10) as pool:
            results = list(pool.map(trial, [case] * 10))
        print(f"  {case[1]:22} {results.count('pass')}/10 pass  {sorted({r for r in results if r != 'pass'})}")
