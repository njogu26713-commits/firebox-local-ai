# Firebox Local AI

A local-first Ubuntu workstation for general AI chat and authorized web security work. The current milestone delivers the React/Vite dashboard, FastAPI API, real Ollama model discovery/chat, MongoDB-backed conversations, live dependency status, and an authorization-gated assessment record. It intentionally does not launch scanners yet.

## Requirements

Ubuntu, Python 3.11+, Node.js 20+, pnpm 10+, MongoDB, and Ollama. Start MongoDB and Ollama locally, then install a model, for example `ollama pull qwen3:4b`.

## Run locally

```bash
cp .env.example backend/.env
python3 -m venv .venv
. .venv/bin/activate
pip install -r backend/requirements.txt
pnpm install
```

In one terminal start the API:

```bash
cd backend
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

In another terminal start the UI:

```bash
pnpm dev --host 127.0.0.1
```

Open `http://127.0.0.1:3000`. Configure MongoDB and Ollama only through `backend/.env`. Both services should remain bound to loopback unless you deliberately configure otherwise. An unavailable dependency is reported as unavailable; the application does not fabricate successful responses.

## Checks

```bash
PYTHONPATH=backend pytest backend/tests
pnpm --dir frontend build
```

## Safety and current scope

Creating an assessment requires the user to confirm ownership or written authorization and stores a domain-only target; creation does not run a test. The terminal and active penetration-test modules are not enabled in this first milestone. Do not use the application against systems without authorization. The code and setup are under active development; review scope and commands before any future active testing feature is used.

## Data and secrets

MongoDB is the only primary data store. Generated PDFs and logs are intended for local disk, not the database. `.env`, logs, reports and local data are excluded from Git. Never add credentials, exported user data, or target-specific private evidence to the public repository.
