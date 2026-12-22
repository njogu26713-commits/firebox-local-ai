"""Read-only API helpers for workspace sections."""

import os
import platform
import shutil
import subprocess
import sys

from fastapi import APIRouter, HTTPException, Query
from pymongo.errors import PyMongoError

from app.ai.ollama import OllamaUnavailable, list_models

router = APIRouter(prefix="/api")


def _database():
    from app.main import app

    db = getattr(app.state, "db", None)
    if db is None:
        raise HTTPException(503, "MongoDB is unavailable. Start MongoDB locally and retry.")
    return db


def _clean(record: dict) -> dict:
    record = dict(record)
    record["id"] = str(record.pop("_id"))
    return record


def _paged(collection_name: str, limit: int, offset: int, sort_field: str):
    db = _database()
    try:
        coll = getattr(db, collection_name)
        records = coll.find({}).sort(sort_field, -1).skip(offset).limit(limit)
        items = [_clean(record) for record in records]
        total = coll.count_documents({})
    except PyMongoError as exc:
        raise HTTPException(503, "MongoDB is unavailable. Start MongoDB locally and retry.") from exc
    return {"items": items, "total": total, "limit": limit, "offset": offset}


def _pagination(limit: int, offset: int):
    if limit < 1 or limit > 100:
        raise HTTPException(422, "limit must be between 1 and 100")
    if offset < 0:
        raise HTTPException(422, "offset must be non-negative")
    return limit, offset


@router.get("/assessments")
def assessments(limit: int = Query(30), offset: int = Query(0)):
    limit, offset = _pagination(limit, offset)
    return _paged("assessments", limit, offset, "created_at")


@router.get("/findings")
def findings(limit: int = Query(30), offset: int = Query(0)):
    limit, offset = _pagination(limit, offset)
    return _paged("findings", limit, offset, "created_at")


@router.get("/reports")
def reports(limit: int = Query(30), offset: int = Query(0)):
    limit, offset = _pagination(limit, offset)
    return _paged("reports", limit, offset, "created_at")


TOOLS = {
    "nmap": "Network mapper",
    "masscan": "Fast port scanner",
    "httpx": "HTTP toolkit",
    "nuclei": "Vulnerability scanner",
    "subfinder": "Subdomain discovery",
    "amass": "Attack surface mapping",
    "nikto": "Web server scanner",
    "sqlmap": "SQL injection testing tool",
    "ffuf": "Web fuzzer",
    "gobuster": "Directory and DNS brute-forcing tool",
    "whatweb": "Web technology fingerprinting",
    "curl": "HTTP client",
    "git": "Version control",
}


@router.get("/tools")
def tools():
    return {"items": [
        {"name": name, "description": description, "available": shutil.which(name) is not None}
        for name, description in TOOLS.items()
    ]}


def _memory():
    try:
        values = {}
        with open("/proc/meminfo", encoding="ascii") as stream:
            for line in stream:
                key, value, *_ = line.split()
                if key in ("MemTotal:", "MemAvailable:"):
                    values[key] = int(value) * 1024
        total = values["MemTotal:"]
        available = values["MemAvailable:"]
        return {"total_bytes": total, "available_bytes": available, "used_bytes": total - available}
    except (OSError, KeyError, ValueError):
        return None


@router.get("/diagnostics")
async def diagnostics():
    db = getattr(__import__("app.main", fromlist=["app"]).app.state, "db", None)
    mongodb = False
    if db is not None:
        try:
            db.command("ping")
            mongodb = True
        except PyMongoError:
            pass
    try:
        await list_models()
        ollama = True
    except OllamaUnavailable:
        ollama = False

    node = shutil.which("node")
    node_version = None
    if node:
        try:
            result = subprocess.run([node, "--version"], capture_output=True, text=True, timeout=2, check=True)
            node_version = result.stdout.strip()
        except (OSError, subprocess.SubprocessError):
            node_version = None
    disk = shutil.disk_usage(os.getcwd())
    return {
        "os": {"system": platform.system(), "release": platform.release(), "machine": platform.machine()},
        "python": {"version": platform.python_version(), "executable": sys.executable},
        "node": {"installed": node is not None and node_version is not None, "version": node_version},
        "ram": _memory(),
        "disk": {"path": os.getcwd(), "total_bytes": disk.total, "used_bytes": disk.used, "free_bytes": disk.free},
        "services": {"mongodb": mongodb, "ollama": ollama},
    }
