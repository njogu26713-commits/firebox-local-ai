from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.database import Database
from app.settings import get_settings

_client: MongoClient | None = None

def connect() -> Database:
    global _client
    settings = get_settings()
    _client = MongoClient(settings.mongodb_uri, serverSelectionTimeoutMS=1200)
    db = _client[settings.mongodb_database]
    db.conversations.create_index([("updated_at", DESCENDING)])
    db.messages.create_index([("conversation_id", ASCENDING), ("created_at", ASCENDING)])
    db.assessments.create_index([("created_at", DESCENDING)])
    db.findings.create_index([("assessment_id", ASCENDING), ("severity", ASCENDING)])
    db.tool_executions.create_index([("created_at", DESCENDING)])
    db.reports.create_index([("assessment_id", ASCENDING)])
    db.target_profiles.create_index([("domain", ASCENDING)], unique=True)
    db.settings.create_index([("key", ASCENDING)], unique=True)
    return db

def close() -> None:
    global _client
    if _client:
        _client.close()
        _client = None
