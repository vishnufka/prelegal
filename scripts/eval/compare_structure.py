"""First-turn filling: test schema order, hiding blank values, and reasoning effort."""
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import date

from pydantic import create_model

import prelegal_backend.main  # noqa: F401  (loads .env)
from prelegal_backend import doc_chat, llm
from prelegal_backend.doc_chat import ChatRequest, ChatResponse

exec(open(__file__.replace("compare_structure.py", "compare_roles.py")).read().split("def trial(")[0])  # CASES, BLANK_NOTE
BASE = BLANK_NOTE
CASES = [c for c in CASES if c[1] in ("dpa", "partnership-agreement")]


def make_fill(fields_first=False, hide_blank=False, effort="low"):
    def fill(doc, messages, fields):
        model = doc_chat.fields_model(doc)
        current = model.model_validate(fields).model_dump(by_alias=True)
        order = {"fields": (model, ...), "reply": (str, ...)} if fields_first else {"reply": (str, ...), "fields": (model, ...)}
        turn_model = create_model("DocTurn", **order)
        blank = all(not v for v in current["terms"].values()) and all(
            not any(p.values()) for p in current["parties"].values())
        values = "(nothing recorded yet)" if hide_blank and blank else json.dumps(current, indent=2)
        system = BASE.format(name=doc.name, description=doc.description, parties=", ".join(doc.parties),
                             terms=", ".join(doc.terms), today=date.today().isoformat(), fields=values)
        r = llm.completion(model=llm.MODEL, messages=[{"role": "system", "content": system},
                           *(m.model_dump() for m in messages)], response_format=turn_model,
                           reasoning_effort=effort, extra_body=llm.EXTRA_BODY)
        turn = turn_model.model_validate_json(r.choices[0].message.content)
        return ChatResponse(reply=turn.reply, document_id=doc.id, fields=turn.fields.model_dump(by_alias=True))
    return fill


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


for name, fill in [("fields-first", make_fill(fields_first=True)), ("hide-blank", make_fill(hide_blank=True)),
                   ("effort=medium", make_fill(effort="medium"))]:
    doc_chat._fill = fill
    print(f"--- {name}")
    for case in CASES:
        with ThreadPoolExecutor(10) as pool:
            results = list(pool.map(trial, [case] * 10))
        print(f"  {case[1]:22} {results.count('pass')}/10 pass  {sorted({r for r in results if r != 'pass'})}")
