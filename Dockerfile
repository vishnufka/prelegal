# --- Build the static frontend -------------------------------------------
FROM node:26-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# The NDA page reads ../templates at build time.
COPY templates/ /app/templates/
RUN npm run build

# --- Python runtime --------------------------------------------------------
FROM python:3.15-slim
COPY --from=ghcr.io/astral-sh/uv:0.13 /uv /usr/local/bin/uv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy
WORKDIR /app/backend
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --locked --no-dev --no-install-project
COPY backend/ ./
RUN uv sync --locked --no-dev
COPY --from=frontend /app/frontend/out ./static

# The SQLite database lives inside the container and is recreated on every start.
ENV STATIC_DIR=/app/backend/static DATABASE_PATH=/app/backend/data/prelegal.db
EXPOSE 8000
CMD ["/app/backend/.venv/bin/uvicorn", "prelegal_backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
