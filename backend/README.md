# Prelegal backend

FastAPI app (uv project). It recreates the SQLite database on every start and
serves the statically exported frontend when `STATIC_DIR` points at it.

```bash
uv run uvicorn prelegal_backend.main:app --reload --port 8000   # dev
uv run pytest                                                   # tests
```

Environment variables:

- `DATABASE_PATH` – SQLite file (default `data/prelegal.db`); deleted and recreated at startup.
- `STATIC_DIR` – directory of the exported frontend (default `static`); skipped if missing.
