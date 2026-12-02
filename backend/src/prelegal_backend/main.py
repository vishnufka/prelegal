import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from . import auth, doc_chat, documents, drafts
from .db import init_db

# Local runs read OPENROUTER_API_KEY from the repo's .env; in Docker it comes from --env-file.
load_dotenv(Path(__file__).resolve().parents[3] / ".env")

api = APIRouter(prefix="/api")
logger = logging.getLogger(__name__)
api.include_router(auth.router)
api.include_router(drafts.router)


@api.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@api.get("/documents")
def list_documents() -> list[documents.Document]:
    return documents.list_documents()


@api.get("/documents/{doc_id}")
def get_document(doc_id: str) -> documents.DocumentDetail:
    try:
        return documents.get_document(doc_id)
    except KeyError:
        raise HTTPException(404, f"Unknown document: {doc_id}") from None


@api.post("/chat", response_model_by_alias=True, dependencies=[Depends(auth.current_user)])
def chat(request: doc_chat.ChatRequest) -> doc_chat.ChatResponse:
    try:
        return doc_chat.respond(request)
    except KeyError:
        raise HTTPException(404, f"Unknown document: {request.document_id}") from None
    except doc_chat.InvalidFields as error:
        raise HTTPException(422, error.errors) from None
    except Exception as error:
        logger.exception("AI chat failed")
        raise HTTPException(502, "The AI assistant is unavailable. Please try again.") from error


def create_app(database_path: Path, static_dir: Path) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        init_db(database_path)
        yield

    app = FastAPI(title="Prelegal", lifespan=lifespan)
    app.state.database_path = database_path
    app.include_router(api)
    # Mounted last so /api routes take precedence over the static frontend.
    if Path(static_dir).is_dir():
        app.mount("/", StaticFiles(directory=static_dir, html=True), name="frontend")
    return app


app = create_app(
    database_path=Path(os.environ.get("DATABASE_PATH", "data/prelegal.db")),
    static_dir=Path(os.environ.get("STATIC_DIR", "static")),
)
