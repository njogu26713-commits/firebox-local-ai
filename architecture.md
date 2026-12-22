# Firebox Local AI — Architecture & Design

## Design direction
Use the user's specified black/charcoal workstation palette with Firebox orange, sharp corners, clean professional typography, and responsive desktop-first layout. The visual language is a disciplined operations console: prioritize readable evidence, status, and command context over decorative imagery. Use compact navigation, a central work surface, and a narrow contextual panel; animate only state transitions and live activity indicators, with reduced-motion support. Brand essence: a precise, capable local security workstation for authorized website owners; personality: focused, transparent, controlled. Voice is direct and evidence-based; e.g. “Scope first. Findings second.” and “No result is reported unless a tool produced it.” Use a simple geometric firebox/shield monogram and orange status accents.

## Runtime architecture
- `frontend/`: React + Vite + TypeScript application, served locally on loopback. Browser code calls only the local FastAPI origin and contains no MongoDB or model credentials.
- `backend/app/`: FastAPI application with modular routers and services. Ollama client communicates with `OLLAMA_URL` and `OLLAMA_MODEL`; model discovery uses the local Ollama API. Mongo access uses PyMongo and `MONGODB_URI`/`MONGODB_DATABASE`. WebSocket endpoints can stream chat and command status.
- `backend/app/ai/`: conversation orchestration, Ollama transport and model selection.
- `backend/app/terminal/`: controlled subprocess execution, scope checks, allowlisted tooling, timeouts, output capture and audit logging.
- `backend/app/reconnaissance/` and `backend/app/osint/`: passive collection modules with source/date and network-request labels.
- `backend/app/security/`: explicit authorization/scope checks and safe assessment workflow; no unrestricted shell or automatic execution of every installed tool.
- `backend/app/reports/`: ReportLab generation with report files on disk and metadata in MongoDB.
- `tests/`: Python API and service tests; frontend tests as practical.
- Root includes local run orchestration, `.env.example`, `README.md`, and `.gitignore`; secrets, generated PDFs, logs, and database data are excluded.

## Configuration and local operations
Environment variables configure MongoDB and Ollama. Defaults bind local components to loopback. The frontend dev server is the Manus Preview surface; full integrations require the user's Ubuntu machine to run local MongoDB and Ollama, and no cloud service substitutes those dependencies. Provide dependency health diagnostics and fail visibly on unavailable integrations. Avoid automatic software installation or system configuration changes.

## Data and security model
MongoDB is the sole primary application database. Collection documents use unique identifiers, timestamps, validated fields, indexes, and references. Conversations and assessments remain separately scoped. Store PDF paths and report metadata rather than PDF binaries. Terminal requests are validated server-side, scope-bound, timeout-limited and auditable; high-impact operations require explicit approval. External OSINT is labeled as internet-accessing. Local AI inference stays on the configured local Ollama endpoint.

## Build sequence
Phase 1: establish interface, real Ollama chat/model discovery, Mongo persistence, configuration, and diagnostics. Phase 2: controlled terminal and passive reconnaissance/OSINT. Phase 3: approved scoped assessment modules and finding lifecycle. Phase 4: PDF reports and assessment history. Phase 5: targeted tests, hardening, Ubuntu documentation, and public GitHub mirror. Any function that depends on unavailable external local services remains explicitly unverified until exercised against them.
