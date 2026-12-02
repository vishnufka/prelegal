import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import APIRouter, FastAPI
from fastapi.staticfiles import StaticFiles

from .db import init_db

api = APIRouter(prefix="/api")


@api.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


def create_app(database_path: Path, static_dir: Path) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        init_db(database_path)
        yield

    app = FastAPI(title="Prelegal", lifespan=lifespan)
    app.include_router(api)
    # Mounted last so /api routes take precedence over the static frontend.
    if Path(static_dir).is_dir():
        app.mount("/", StaticFiles(directory=static_dir, html=True), name="frontend")
    return app


app = create_app(
    database_path=Path(os.environ.get("DATABASE_PATH", "data/prelegal.db")),
    static_dir=Path(os.environ.get("STATIC_DIR", "static")),
)
