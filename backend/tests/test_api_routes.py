from fastapi.testclient import TestClient

from app.main import app
from app import routes_api


class Cursor:
    def __init__(self, records):
        self.records = records
        self.operations = []

    def sort(self, field, direction):
        self.operations.append(("sort", field, direction))
        self.records.sort(key=lambda row: row.get(field), reverse=direction < 0)
        return self

    def skip(self, count):
        self.operations.append(("skip", count))
        self.records = self.records[count:]
        return self

    def limit(self, count):
        self.operations.append(("limit", count))
        self.records = self.records[:count]
        return self

    def __iter__(self):
        return iter(self.records)


class Collection:
    def __init__(self, records):
        self.records = records

    def find(self, query):
        assert query == {}
        return Cursor([dict(record) for record in self.records])

    def count_documents(self, query):
        assert query == {}
        return len(self.records)


class Database:
    def __init__(self, **collections):
        self.__dict__.update(collections)


def test_assessments_reads_paginated_mongodb_data(monkeypatch):
    rows = [
        {"_id": f"a{i}", "domain": f"site{i}.test", "status": "created", "created_at": i}
        for i in range(4)
    ]
    monkeypatch.setattr(app.state, "db", Database(assessments=Collection(rows)), raising=False)
    response = TestClient(app).get("/api/assessments?limit=2&offset=1")
    assert response.status_code == 200
    assert response.json() == {
        "items": [
            {"id": "a2", "domain": "site2.test", "status": "created", "created_at": 2},
            {"id": "a1", "domain": "site1.test", "status": "created", "created_at": 1},
        ],
        "total": 4,
        "limit": 2,
        "offset": 1,
    }


def test_findings_and_reports_read_their_real_collections(monkeypatch):
    findings = [{"_id": "f1", "title": "Imported record", "created_at": 1}]
    reports = [{"_id": "r1", "name": "Existing report", "created_at": 2}]
    monkeypatch.setattr(app.state, "db", Database(findings=Collection(findings), reports=Collection(reports)), raising=False)
    client = TestClient(app)
    assert client.get("/api/findings").json()["items"] == [{"id": "f1", "title": "Imported record", "created_at": 1}]
    assert client.get("/api/reports").json()["items"] == [{"id": "r1", "name": "Existing report", "created_at": 2}]


def test_database_unavailable_returns_actionable_503_for_lists(monkeypatch):
    monkeypatch.setattr(app.state, "db", None, raising=False)
    client = TestClient(app)
    for endpoint in ("assessments", "findings", "reports"):
        response = client.get(f"/api/{endpoint}")
        assert response.status_code == 503
        assert "start mongodb locally" in response.json()["detail"].lower()


def test_tools_reflect_actual_executable_detection(monkeypatch):
    monkeypatch.setattr(routes_api.shutil, "which", lambda name: "/usr/bin/nmap" if name == "nmap" else None)
    response = TestClient(app).get("/api/tools")
    assert response.status_code == 200
    tools = {item["name"]: item for item in response.json()["items"]}
    assert tools["nmap"]["available"] is True
    assert tools["nuclei"]["available"] is False


def test_diagnostics_reports_real_mongodb_and_ollama_states(monkeypatch):
    class BrokenDatabase:
        @staticmethod
        def command(_):
            from pymongo.errors import ServerSelectionTimeoutError
            raise ServerSelectionTimeoutError("offline")

    async def unavailable():
        raise routes_api.OllamaUnavailable("offline")

    monkeypatch.setattr(app.state, "db", BrokenDatabase(), raising=False)
    monkeypatch.setattr(routes_api, "list_models", unavailable)
    response = TestClient(app).get("/api/diagnostics")
    assert response.status_code == 200
    data = response.json()
    assert data["services"] == {"mongodb": False, "ollama": False}
    assert data["os"]["system"]
    assert data["python"]["version"]
    assert "total_bytes" in data["disk"]
    assert "available_bytes" in data["ram"]


def test_assessment_pagination_rejects_invalid_limits():
    assert TestClient(app).get("/api/assessments?limit=0").status_code == 422
    assert TestClient(app).get("/api/assessments?offset=-1").status_code == 422
