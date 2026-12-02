import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import nda_chat
from .db import init_db

# Local runs read OPENROUTER_API_KEY from the repo's .env; in Docker it comes from --env-file.
load_dotenv(Path(__file__).resolve().parents[3] / ".env")

api = APIRouter(prefix="/api")
logger = logging.getLogger(__name__)


@api.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


class ChatRequest(BaseModel):
    messages: list[nda_chat.Message] = Field(min_length=1)
    fields: nda_chat.NdaFields


@api.post("/chat")
def chat(request: ChatRequest) -> nda_chat.ChatTurn:
    try:
        return nda_chat.respond(request.messages, request.fields)
    except Exception as error:
        logger.exception("AI chat failed")
        raise HTTPException(502, "The AI assistant is unavailable. Please try again.") from error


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
