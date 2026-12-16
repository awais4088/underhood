"""Provider-agnostic LLM client.

Talks to any OpenAI-compatible /chat/completions endpoint, so switching between
Gemini, Groq, OpenRouter, OpenAI or a local model only needs .env changes.
"""

import json
import re
import time
from collections.abc import Callable
from typing import Any, Protocol

import httpx

from app.core.config import get_settings


class AIError(Exception):
    """The AI call failed or returned something unusable."""


class AINotConfiguredError(AIError):
    pass


Message = dict[str, str]  # {"role": "system" | "user" | "assistant", "content": "..."}

BAD_REQUEST = 400
TOO_MANY_REQUESTS = 429
FIRST_SERVER_ERROR = 500
ERROR_TEXT_PREVIEW_CHARS = 300
JSON_PARSE_ATTEMPTS = 2


class LLMClient(Protocol):
    model: str

    def complete(
        self, messages: list[Message], *, json_output: bool = False, temperature: float = 0.4
    ) -> str: ...


class OpenAICompatibleClient:
    def __init__(
        self,
        base_url: str,
        api_key: str,
        model: str,
        timeout: float,
        *,
        max_retries: int = 2,
        backoff_seconds: float = 1.0,
        http: httpx.Client | None = None,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.model = model
        self.timeout = timeout
        self.max_retries = max_retries
        self.backoff_seconds = backoff_seconds
        self._http = http  # None: a one-off connection per request
        self._sleep = sleep

    def complete(
        self, messages: list[Message], *, json_output: bool = False, temperature: float = 0.4
    ) -> str:
        if not self.api_key:
            raise AINotConfiguredError("No AI provider configured. Set LLM_API_KEY in backend/.env.")
        payload: dict[str, Any] = {"model": self.model, "messages": messages, "temperature": temperature}
        if json_output:
            payload["response_format"] = {"type": "json_object"}

        res = self._post_with_retries(payload)
        if res.status_code == BAD_REQUEST and json_output:
            # Some providers or models don't support response_format: ask again without it.
            payload.pop("response_format")
            res = self._post_with_retries(payload)
        if res.status_code >= BAD_REQUEST:
            raise AIError(f"AI provider returned {res.status_code}: {res.text[:ERROR_TEXT_PREVIEW_CHARS]}")
        return _reply_text(res)

    def _post_with_retries(self, payload: dict[str, Any]) -> httpx.Response:
        """POST, retrying rate limits and provider errors with exponential backoff."""
        res = self._post(payload)
        for retry in range(self.max_retries):
            if not _is_retryable(res.status_code):
                break
            self._sleep(self.backoff_seconds * 2**retry)
            res = self._post(payload)
        return res

    def _post(self, payload: dict[str, Any]) -> httpx.Response:
        post = self._http.post if self._http else httpx.post
        try:
            return post(
                f"{self.base_url}/chat/completions",
                json=payload,
                headers={"Authorization": f"Bearer {self.api_key}"},
                timeout=self.timeout,
            )
        except httpx.HTTPError as exc:
            raise AIError(f"Could not reach the AI provider: {exc}") from exc


def _is_retryable(status_code: int) -> bool:
    return status_code == TOO_MANY_REQUESTS or status_code >= FIRST_SERVER_ERROR


def _reply_text(res: httpx.Response) -> str:
    try:
        content = res.json()["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise AIError("Unexpected response from the AI provider") from exc
    if content is None:
        return ""
    if not isinstance(content, str):
        raise AIError("Unexpected response from the AI provider")
    return content


def complete_json(client: LLMClient, messages: list[Message], temperature: float = 0.3) -> dict[str, Any]:
    """Ask for a JSON object and parse it, tolerating text around it. Retries once."""
    last_error: Exception | None = None
    for _ in range(JSON_PARSE_ATTEMPTS):
        raw = client.complete(messages, json_output=True, temperature=temperature)
        try:
            return parse_json_object(raw)
        except ValueError as exc:
            last_error = exc
    raise AIError(f"AI returned invalid JSON: {last_error}")


FENCED_BLOCK = re.compile(r"```[A-Za-z]*\s*(.*?)```", re.DOTALL)


def parse_json_object(raw: str) -> dict[str, Any]:
    """Find the JSON object in a reply. Tried in order: the whole reply, each fenced code
    block, then the first balanced {...} object in the text."""
    for candidate in [raw, *FENCED_BLOCK.findall(raw)]:
        try:
            data = json.loads(candidate)
        except ValueError:
            continue
        if isinstance(data, dict):
            return data
    data = _first_embedded_object(raw)
    if data is None:
        raise ValueError("no JSON object found in the reply")
    return data


def _first_embedded_object(text: str) -> dict[str, Any] | None:
    decoder = json.JSONDecoder()
    for match in re.finditer(r"\{", text):
        try:
            data, _ = decoder.raw_decode(text, match.start())
        except ValueError:
            continue
        if isinstance(data, dict):
            return data
    return None


def get_llm() -> LLMClient:
    s = get_settings()
    return OpenAICompatibleClient(
        s.llm_base_url,
        s.llm_api_key,
        s.llm_model,
        s.llm_timeout_seconds,
        max_retries=s.llm_max_retries,
        backoff_seconds=s.llm_retry_backoff_seconds,
    )
