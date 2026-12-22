#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
if [[ ! -x "$ROOT/.venv/bin/uvicorn" ]]; then
  echo "Python environment is missing. Run: python3 -m venv .venv && . .venv/bin/activate && pip install -r backend/requirements.txt" >&2
  exit 1
fi
if ! command -v pnpm >/dev/null 2>&1; then
  echo "pnpm is required. Install Node.js and pnpm as documented in README.md." >&2
  exit 1
fi
if [[ ! -d "$ROOT/node_modules" ]]; then
  echo "Frontend dependencies are missing. Run: pnpm install" >&2
  exit 1
fi
if ! curl --silent --fail --max-time 2 "${OLLAMA_URL:-http://127.0.0.1:11434}/api/tags" >/dev/null; then
  echo "Ollama is not responding at ${OLLAMA_URL:-http://127.0.0.1:11434}. Start Ollama and install a model first." >&2
  exit 1
fi
pnpm --dir frontend build
cd "$ROOT/backend"
exec "$ROOT/.venv/bin/uvicorn" app.main:app --host 127.0.0.1 --port "${API_PORT:-8000}"
