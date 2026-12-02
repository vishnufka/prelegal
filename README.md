# prelegal

Toy SaaS for drafting legal agreements from the Common Paper templates in `templates/`.

## Run it

Everything runs in one Docker container at <http://localhost:8000>:

```bash
scripts/start-mac.sh      # or scripts/start-linux.sh, scripts/start-windows.ps1
scripts/stop-mac.sh       # or scripts/stop-linux.sh,  scripts/stop-windows.ps1
```

Create an account to start drafting; your documents are saved to it as you work. The
database is temporary: accounts and documents are wiped whenever the app restarts. The AI chat
needs `OPENROUTER_API_KEY` in `.env` at the repo root.

## Layout

- `frontend/` – Next.js app, exported as static files (`npm run build` → `out/`).
- `backend/` – FastAPI (uv project). Serves `/api/*` and the exported frontend; recreates
  the SQLite database on every start.
- `templates/`, `catalog.json` – the agreement templates.

## Develop

```bash
cd frontend && npm install && npm run dev                  # http://localhost:3000, /api proxied to :8000
cd backend && uv run uvicorn prelegal_backend.main:app --reload --port 8000
cd frontend && npm test && npm run lint
cd backend && uv run pytest                                # add -m live to call the real LLM
```
