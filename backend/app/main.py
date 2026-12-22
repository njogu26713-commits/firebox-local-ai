from contextlib import asynccontextmanager
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from pathlib import Path
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pymongo.errors import PyMongoError

from app.ai.ollama import OllamaUnavailable, chat as ollama_chat, list_models
from app.db.client import close, connect
from app.settings import get_settings
from app.routes_api import router as workspace_router

@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        db = connect()
        db.command("ping")
        app.state.db = db
    except PyMongoError:
        app.state.db = None
    yield
    close()

app = FastAPI(title="Firebox Local AI API", version="0.1.0", lifespan=lifespan)
app.include_router(workspace_router)
settings = get_settings()
app.add_middleware(CORSMiddleware, allow_origins=[settings.frontend_origin], allow_credentials=False, allow_methods=["GET", "POST"], allow_headers=["Content-Type"])

class ChatInput(BaseModel):
    conversation_id: str | None = None
    message: str = Field(min_length=1, max_length=12000)
    model: str | None = Field(default=None, max_length=100)

class TargetInput(BaseModel):
    domain: str = Field(min_length=3, max_length=253)
    authorization_confirmed: bool

    @classmethod
    def validate_domain(cls, value: str) -> str:
        return value

@app.get("/api/health")
async def health():
    ollama_ok = False
    try:
        await list_models()
        ollama_ok = True
    except OllamaUnavailable:
        pass
    db_ok = False
    db = getattr(app.state, "db", None)
    if db is not None:
        try:
            db.command("ping")
            db_ok = True
        except PyMongoError:
            pass
    return {"status": "ok" if ollama_ok and db_ok else "degraded", "ollama": ollama_ok, "mongodb": db_ok, "mode": "local"}

@app.get("/api/models")
async def models():
    try:
        return {"models": await list_models(), "selected": settings.ollama_model}
    except OllamaUnavailable as exc:
        raise HTTPException(503, str(exc)) from exc

@app.post("/api/chat")
async def send_chat(payload: ChatInput):
    db = getattr(app.state, "db", None)
    if db is None:
        raise HTTPException(503, "MongoDB is unavailable. Start MongoDB locally and retry.")
    now = datetime.now(timezone.utc)
    conversation_id = payload.conversation_id or str(uuid4())
    convo = db.conversations.find_one({"_id": conversation_id})
    if convo is None:
        db.conversations.insert_one({"_id": conversation_id, "title": payload.message[:80], "created_at": now, "updated_at": now})
    history = list(db.messages.find({"conversation_id": conversation_id}, {"_id": 0, "role": 1, "content": 1}).sort("created_at", 1).limit(80))
    history.append({"role": "user", "content": payload.message})
    try:
        answer = await ollama_chat(history, payload.model)
    except OllamaUnavailable as exc:
        raise HTTPException(503, str(exc)) from exc
    db.messages.insert_many([
        {"_id": str(uuid4()), "conversation_id": conversation_id, "role": "user", "content": payload.message, "model": payload.model or settings.ollama_model, "created_at": now},
        {"_id": str(uuid4()), "conversation_id": conversation_id, "role": "assistant", "content": answer, "model": payload.model or settings.ollama_model, "created_at": datetime.now(timezone.utc)},
    ])
    db.conversations.update_one({"_id": conversation_id}, {"$set": {"updated_at": datetime.now(timezone.utc)}})
    return {"conversation_id": conversation_id, "answer": answer, "model": payload.model or settings.ollama_model}

@app.get("/api/conversations")
async def conversations(limit: int = 30, offset: int = 0):
    db = getattr(app.state, "db", None)
    if db is None:
        raise HTTPException(503, "MongoDB is unavailable.")
    limit = max(1, min(limit, 100))
    records = db.conversations.find({}, {"_id": 1, "title": 1, "created_at": 1, "updated_at": 1}).sort("updated_at", -1).skip(max(0, offset)).limit(limit)
    return {"items": [{**r, "id": r.pop("_id")} for r in records]}

@app.post("/api/assessments")
async def create_assessment(payload: TargetInput):
    if not payload.authorization_confirmed:
        raise HTTPException(400, "Confirm authorization and assessment scope before creating an assessment.")
    domain = payload.domain.lower().strip().rstrip(".")
    if any(char in domain for char in "/:@?#") or " " in domain:
        raise HTTPException(400, "Enter a domain only; paths and URLs are not accepted here.")
    db = getattr(app.state, "db", None)
    if db is None:
        raise HTTPException(503, "MongoDB is unavailable.")
    record = {"_id": str(uuid4()), "domain": domain, "status": "created", "scope": {"authorized": True}, "created_at": datetime.now(timezone.utc)}
    db.assessments.insert_one(record)
    return {"id": record["_id"], "domain": domain, "status": record["status"]}


# In production the API serves the built UI from the same loopback origin.
FRONTEND_DIST = Path(__file__).resolve().parents[2] / ".." / "frontend" / "dist"
if FRONTEND_DIST.is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    async def serve_frontend(path: str):
        candidate = (FRONTEND_DIST / path).resolve()
        if path and candidate.is_relative_to(FRONTEND_DIST.resolve()) and candidate.is_file():
            return FileResponse(candidate)
        index = FRONTEND_DIST / "index.html"
        if index.is_file():
            return FileResponse(index)
        raise HTTPException(404, "Frontend build is missing. Run pnpm --dir frontend build.")
