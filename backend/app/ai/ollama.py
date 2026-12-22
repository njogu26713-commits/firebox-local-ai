import httpx
from app.settings import get_settings

class OllamaUnavailable(RuntimeError):
    pass

def _base() -> str:
    return get_settings().ollama_url.rstrip("/")

async def list_models() -> list[dict]:
    try:
        async with httpx.AsyncClient(timeout=4) as client:
            response = await client.get(f"{_base()}/api/tags")
            response.raise_for_status()
        return response.json().get("models", [])
    except (httpx.HTTPError, ValueError) as exc:
        raise OllamaUnavailable("Ollama is unavailable at the configured local endpoint.") from exc

async def chat(messages: list[dict], model: str | None = None) -> str:
    chosen = model or get_settings().ollama_model
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(180)) as client:
            response = await client.post(f"{_base()}/api/chat", json={"model": chosen, "messages": messages, "stream": False})
            response.raise_for_status()
        answer = response.json().get("message", {}).get("content")
        if not isinstance(answer, str) or not answer.strip():
            raise OllamaUnavailable("Ollama returned no message content.")
        return answer
    except httpx.HTTPError as exc:
        raise OllamaUnavailable("Ollama could not complete the request; no response was fabricated.") from exc
