# Firebox Local AI

Firebox is a local-first Ubuntu security workstation. The app runs a real FastAPI backend and React interface, calls the local Ollama API for model discovery/chat, and uses MongoDB for persistent records. The published source repository is not a substitute for a running local instance.

## Local production run

Requirements: Ubuntu 22.04+, Python 3.11+, Node.js 20+, pnpm 10+, MongoDB, and Ollama. Install and start Ollama and MongoDB using their official Ubuntu instructions. Pull the configured model, e.g. `ollama pull qwen3:4b`.

From the repository root:

```bash
cp .env.example backend/.env
python3 -m venv .venv
. .venv/bin/activate
pip install -r backend/requirements.txt
pnpm install
./scripts/run-local.sh
```

Open `http://127.0.0.1:8000`. The launcher checks dependencies, builds the production UI and runs the API bound to loopback. It fails with an actionable message if Ollama is unavailable; MongoDB connection health is reported by the real `/api/health` endpoint. For frontend development, run FastAPI on `127.0.0.1:8000` and use `pnpm --dir frontend dev`; Vite proxies `/api` to the backend.

Set `MONGODB_URI`, `MONGODB_DATABASE`, `OLLAMA_URL`, `OLLAMA_MODEL`, `API_PORT` and `REPORTS_DIR` in `backend/.env`. Do not bind the local service to `0.0.0.0` or expose MongoDB/Ollama to the internet. This local build is not configured for public multi-user hosting; it has no user authentication.

## Verification

```bash
PYTHONPATH=backend .venv/bin/pytest -q backend/tests
pnpm --dir frontend build
```

The current API covers actual Ollama model discovery and chat, conversation persistence, runtime health checks and authorized scope creation. Assessment creation stores scope but does not launch a scan. Reconnaissance execution, terminal integration, findings lifecycle and PDF generation remain under development and are not claimed as complete. The UI must not imply those workflows ran.
