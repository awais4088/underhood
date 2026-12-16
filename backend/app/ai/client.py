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


class AIRateLimitedError(AIError):
    """The provider kept refusing with 429 (rate limit) after every retry."""


Message = dict[str, str]  # {"role": "system" | "user" | "assistant", "content": "..."}

BAD_REQUEST = 400
TOO_MANY_REQUESTS = 429
FIRST_SERVER_ERROR = 500
ERROR_TEXT_PREVIEW_CHARS = 300
JSON_PARSE_ATTEMPTS = 2
FINISH_REASON_CUT_OFF = "length"  # the model stopped because it ran out of output tokens
# Providers say how long to wait, in a Retry-After header or in the error text (Groq: "try again in 6.7s").
RETRY_AFTER_IN_TEXT = re.compile(r"try again in ([0-9.]+)s", re.IGNORECASE)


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
        max_retry_wait_seconds: float = 30.0,
        max_output_tokens: int | None = None,
        reasoning_effort: str | None = None,
        http: httpx.Client | None = None,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.model = model
        self.timeout = timeout
        self.max_retries = max_retries
        self.backoff_seconds = backoff_seconds
        self.max_retry_wait_seconds = max_retry_wait_seconds
        self.max_output_tokens = max_output_tokens  # None: the provider's default
        self.reasoning_effort = reasoning_effort  # None: not sent (only reasoning models accept it)
        self._http = http  # None: a one-off connection per request
        self._sleep = sleep

    def complete(
        self, messages: list[Message], *, json_output: bool = False, temperature: float = 0.4
    ) -> str:
        if not self.api_key:
            raise AINotConfiguredError("No AI provider configured. Set LLM_API_KEY in backend/.env.")
        payload: dict[str, Any] = {"model": self.model, "messages": messages, "temperature": temperature}
        if self.max_output_tokens:
            payload["max_tokens"] = self.max_output_tokens
        if self.reasoning_effort:
            payload["reasoning_effort"] = self.reasoning_effort
        if json_output:
            payload["response_format"] = {"type": "json_object"}

        res = self._post_with_retries(payload)
        if res.status_code == BAD_REQUEST and json_output:
            # Some providers or models don't support response_format: ask again without it.
            payload.pop("response_format")
            res = self._post_with_retries(payload)
        if res.status_code == TOO_MANY_REQUESTS:
            raise AIRateLimitedError(
                "The AI provider's rate limit was reached. Wait a minute and try again, or use a model "
                f"or plan with higher limits. Details: {res.text[:ERROR_TEXT_PREVIEW_CHARS]}"
            )
        if res.status_code >= BAD_REQUEST:
            raise AIError(f"AI provider returned {res.status_code}: {res.text[:ERROR_TEXT_PREVIEW_CHARS]}")
        return _reply_text(res)

    def _post_with_retries(self, payload: dict[str, Any]) -> httpx.Response:
        """POST, retrying rate limits and provider errors.

        Waits as long as the provider asks (Retry-After), or with exponential backoff when it
        doesn't say, never longer than max_retry_wait_seconds per retry.
        """
        res = self._post(payload)
        for retry in range(self.max_retries):
            if not _is_retryable(res.status_code):
                break
            backoff = self.backoff_seconds * 2**retry
            wait = max(backoff, _requested_wait_seconds(res) or 0.0)
            self._sleep(min(wait, self.max_retry_wait_seconds))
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


def _requested_wait_seconds(res: httpx.Response) -> float | None:
    """How long the provider asked us to wait before retrying, if it said."""
    header = res.headers.get("retry-after")
    if header:
        try:
            return float(header)
        except ValueError:
            pass  # an HTTP date; fall back to the error text or backoff
    match = RETRY_AFTER_IN_TEXT.search(res.text)
    return float(match.group(1)) if match else None


def _is_retryable(status_code: int) -> bool:
    return status_code == TOO_MANY_REQUESTS or status_code >= FIRST_SERVER_ERROR


def _reply_text(res: httpx.Response) -> str:
    try:
        choice = res.json()["choices"][0]
        content = choice["message"]["content"]
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise AIError("Unexpected response from the AI provider") from exc
    if choice.get("finish_reason") == FINISH_REASON_CUT_OFF:
        # Never use (or cache) a half-written reply.
        raise AIError(
            "The AI's reply was cut off before it finished (it hit the model's output limit). "
            "Try again, or switch to a model with a larger output limit."
        )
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
        max_retry_wait_seconds=s.llm_max_retry_wait_seconds,
        max_output_tokens=s.llm_max_output_tokens,
        reasoning_effort=s.llm_reasoning_effort,
    )
