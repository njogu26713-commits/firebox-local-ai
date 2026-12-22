# Firebox Local AI — Product Requirements

## Product purpose
Firebox Local AI is an Ubuntu-hosted cybersecurity workstation that pairs general-purpose conversation with authorized website reconnaissance and assessment. The user interface is React/Vite; the API is Python/FastAPI; local inference uses Ollama; persistent application records use MongoDB. Optional internet-based OSINT requests must be clearly labeled.

## Phase 1 — working local foundation
- Run the web UI and API locally with clear Ubuntu setup instructions.
- Use Ollama's actual local API for conversation; query installed models and allow selecting an available model.
- Preserve chat context and persist conversations/messages in MongoDB; never substitute fabricated assistant responses when Ollama is unreachable.
- Provide service diagnostics for Ollama, MongoDB and core runtime dependencies.
- Keep MongoDB and model endpoints in backend environment variables, never expose credentials in frontend bundles.

## Phase 2 — controlled operations and passive intelligence
- Provide a terminal/execution interface backed by a controlled Python subprocess service, logging commands, output, duration and exit code.
- Enforce target scope, least privilege, timeouts, safe command policy and user approval before disruptive or destructive operations; never offer unrestricted root execution.
- Add passive reconnaissance and OSINT with source, collection time, and clear distinction between missing, suspected, verified and unverified information.
- Never fabricate results if tools are unavailable or fail.

## Phase 3 — authorized assessment
- Isolate assessment contexts and require an explicitly authorized target and permitted scope before testing.
- Support modular tool detection and safe invocations. Do not run every tool automatically. Active checks must be selected to match an approved objective and scope.
- Distinguish suspected, verified and unverified findings; retain evidence and remediation advice.

## Phase 4 — persistence, reporting and workflow
- Use MongoDB as the sole primary application database; no SQLite.
- Maintain separate collections for users, conversations, messages, assessments, findings, tool executions, report metadata, target profiles, and settings, with indexes, timestamps, validation and pagination.
- Generate professional PDF reports with ReportLab; store PDFs on disk and metadata in MongoDB.
- Support assessment history, pause/resume/stop where safe, findings review, and report downloads.

## Phase 5 — verification and delivery
- Add automated tests for API behavior, validation, command controls, persistence integration boundaries and UI flows.
- Document Ubuntu prerequisites, Ollama model setup, MongoDB environment, run/test commands, scope and safety model, and known service dependencies.
- The public GitHub repository is a separate mirror; the Manus-managed project repository remains canonical for checkpoints.

## Interface requirements
Dark black/charcoal surfaces, Firebox orange accent, sharp-corner controls, professional typography, responsive workstation layout, left navigation, central chat/assessment workspace and a right-side contextual target/status panel. Interface should be cohesive, not a disconnected card dashboard.

## Security boundaries
Authorized targets only. Do not execute commands against unrelated systems or enable credential theft, persistence, data exfiltration or arbitrary command injection. Local services bind to loopback by default. Require approval for high-impact operations. Do not put secrets in prompts, logs or source code.

## Verification honesty
Local Ollama, MongoDB and system tool integrations must be tested against their actual services when available. If these services are absent in the build environment, report that their live integration could not be exercised; do not label such flows as verified or emulate successful results.
