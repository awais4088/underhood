"""Provider-agnostic LLM client.

Talks to any OpenAI-compatible /chat/completions endpoint, so switching between
Gemini, Groq, OpenRouter, OpenAI or a local model only needs .env changes.
"""

import copy
import json
import logging
import re
import time
from collections.abc import Callable
from typing import Any, Protocol

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class AIError(Exception):
    """The AI call failed or returned something unusable.

    str(exc) is the technical detail, for the server log only. The learner sees `user_message`, and the
    frontend tells cases apart by `code` (see main.py).
    """

    code = "ai_error"
    status_code = 502
    user_message = "The AI ran into a problem. Try again in a moment."


class AINotConfiguredError(AIError):
    code = "ai_not_configured"
    status_code = 503
    user_message = "The AI isn't set up yet. Add LLM_API_KEY to backend/.env, then restart the backend."


class AIKeyRejectedError(AIError):
    """The provider refused the API key (401 or 403)."""

    code = "ai_key_rejected"
    status_code = 503
    user_message = (
        "The AI didn't accept the API key. Check LLM_API_KEY in backend/.env, then restart the backend."
    )


class AIRateLimitedError(AIError):
    """The provider kept refusing with 429 (rate limit) after every retry."""

    code = "ai_rate_limited"
    user_message = "The AI is getting too many requests right now. Wait a minute, then try again."


class AIUnreachableError(AIError):
    """The provider couldn't be reached (DNS, connection refused, TLS...)."""

    code = "ai_unreachable"
    user_message = "We couldn't reach the AI. Check your internet connection, then try again."


class AITimeoutError(AIUnreachableError):
    """The provider didn't answer within the timeout."""

    code = "ai_timeout"
    user_message = "The AI took too long to answer. Try again."


class AIReplyCutOffError(AIError):
    """The reply stopped at the model's output limit (finish_reason "length"). Never use a half reply."""

    code = "ai_reply_too_long"
    user_message = "This took the AI too long to write. Try again."


class AIBadReplyError(AIError):
    """The reply was empty, not JSON, or missing required parts."""

    code = "ai_bad_reply"
    user_message = "The AI's answer came back incomplete. Try again."


Message = dict[str, str]  # {"role": "system" | "user" | "assistant", "content": "..."}

BAD_REQUEST = 400
UNAUTHORIZED = 401
FORBIDDEN = 403
TOO_MANY_REQUESTS = 429
# How long an internal user's request waits for the main model before a fallback model answers.
PREFERRED_MODEL_MAX_WAIT_SECONDS = 20.0
FIRST_SERVER_ERROR = 500
ERROR_TEXT_PREVIEW_CHARS = 300
JSON_PARSE_ATTEMPTS = 2
# Added to the system prompt when a reply was cut off at the output limit, before asking once more.
SHORTER_REPLY_NOTE = (
    "Important: your previous reply to this request was too long and was cut off before the end. Answer "
    "again much more briefly: keep the same format and every required part, but shorten every explanation "
    "and example."
)
FINISH_REASON_CUT_OFF = "length"  # the model stopped because it ran out of output tokens
# Providers say how long to wait, in a Retry-After header or in the error text (Groq: "try again in 6.7s").
RETRY_AFTER_IN_TEXT = re.compile(r"try again in ([0-9.]+)s", re.IGNORECASE)


class LLMClient(Protocol):
    model: str

    def complete(
        self, messages: list[Message], *, json_output: bool = False, temperature: float = 0.4, **options: Any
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
        max_retry_wait_seconds: float = 60.0,
        fallback_models: tuple[str, ...] = (),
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
        # Models tried at once, in order, when the main one is rate limited or failing. Providers like Groq
        # limit tokens per minute per model, so a fallback model has its own budget.
        self.fallback_models = tuple(m for m in fallback_models if m and m != model)
        self.last_model: str | None = None  # the model that produced the last reply
        # Internal users: when the main model is busy, wait for it once (briefly) before any fallback.
        self.wait_before_fallback = False
        self.max_output_tokens = max_output_tokens  # None: the provider's default
        self.reasoning_effort = reasoning_effort  # None: not sent (only reasoning models accept it)
        self._http = http  # None: a one-off connection per request
        self._sleep = sleep
        self.last_usage: dict[str, Any] | None = None  # token usage of the last reply, if the provider said

    def complete(
        self,
        messages: list[Message],
        *,
        json_output: bool = False,
        temperature: float = 0.4,
        max_tokens: int | None = None,
    ) -> str:
        """`max_tokens`: the output budget this call needs. It caps the reply when LLM_MAX_OUTPUT_TOKENS
        isn't set, and raises a lower configured cap (a configured cap is never lowered)."""
        if not self.api_key:
            raise AINotConfiguredError("LLM_API_KEY is not set in backend/.env.")
        payload: dict[str, Any] = {"model": self.model, "messages": messages, "temperature": temperature}
        output_cap = max(max_tokens or 0, self.max_output_tokens or 0)
        if output_cap:
            payload["max_tokens"] = output_cap
        if self.reasoning_effort:
            payload["reasoning_effort"] = self.reasoning_effort
        if json_output:
            payload["response_format"] = {"type": "json_object"}

        res = self._post_with_retries(payload)
        if res.status_code == BAD_REQUEST and json_output:
            # Some providers or models don't support response_format: ask again without it.
            payload.pop("response_format")
            res = self._post_with_retries(payload)
        if res.status_code < BAD_REQUEST:
            self.last_usage = _usage(res)
            return _reply_text(res)
        preview = res.text[:ERROR_TEXT_PREVIEW_CHARS]
        details = f"{self.model} at {self.base_url} returned {res.status_code}: {preview}"
        if res.status_code == TOO_MANY_REQUESTS:
            raise AIRateLimitedError(f"The AI provider's rate limit was reached after retries. {details}")
        if res.status_code in (UNAUTHORIZED, FORBIDDEN):
            raise AIKeyRejectedError(f"The AI provider rejected the API key. {details}")
        raise AIError(f"AI provider error. {details}")

    def for_best_quality(self, reasoning_effort: str | None) -> "OpenAICompatibleClient":
        """A copy for internal users: deeper reasoning, and the main model preferred: when it is busy,
        wait for it once before handing the request to a fallback model. Never fails just because the
        main model is busy while a fallback can answer."""
        best = copy.copy(self)
        best.reasoning_effort = reasoning_effort or self.reasoning_effort
        best.wait_before_fallback = True
        return best

    def _post_with_retries(self, payload: dict[str, Any]) -> httpx.Response:
        """POST, getting past rate limits and provider errors.

        A rate limited (429) or failing (5xx) model hands the request to the next fallback model at once.
        When every model refused, waits as long as the provider asked (Retry-After, or the shortest wait
        any model asked for), else with exponential backoff, never longer than max_retry_wait_seconds,
        then goes through the models again, up to max_retries more rounds.
        """
        if self.wait_before_fallback and self.fallback_models:
            res = self._post({**payload, "model": self.model})
            if _is_retryable(res.status_code):
                wait = _requested_wait_seconds(res) or self.backoff_seconds
                self._sleep(min(wait, PREFERRED_MODEL_MAX_WAIT_SECONDS))
                res = self._post({**payload, "model": self.model})
            if not _is_retryable(res.status_code):
                self.last_model = self.model
                return res
            res = self._post_any_model(payload, include_main=False)  # the main model just refused twice
            if not _is_retryable(res.status_code):
                return res
        res = self._post_any_model(payload)
        for retry in range(self.max_retries):
            if not _is_retryable(res.status_code):
                break
            backoff = self.backoff_seconds * 2**retry
            wait = max(backoff, self._shortest_wait or 0.0)
            self._sleep(min(wait, self.max_retry_wait_seconds))
            res = self._post_any_model(payload)
        return res

    def _post_any_model(self, payload: dict[str, Any], *, include_main: bool = True) -> httpx.Response:
        """One try per model (the main model first); the first reply that isn't a refusal wins."""
        self._shortest_wait: float | None = None
        res: httpx.Response | None = None
        models = (self.model, *self.fallback_models) if include_main else self.fallback_models
        for model in models:
            res = self._post({**payload, "model": model})
            if not _is_retryable(res.status_code):
                self.last_model = model
                return res
            wait = _requested_wait_seconds(res)
            if wait is not None:
                self._shortest_wait = wait if self._shortest_wait is None else min(self._shortest_wait, wait)
            if model != self.model or self.fallback_models:
                logger.info("Model %s refused (%s); trying the next model", model, res.status_code)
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
        except httpx.TimeoutException as exc:
            raise AITimeoutError(
                f"No reply from {self.base_url} within {self.timeout}s ({type(exc).__name__})"
            ) from exc
        except httpx.HTTPError as exc:
            raise AIUnreachableError(f"Could not reach {self.base_url}: {type(exc).__name__}: {exc}") from exc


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


def _usage(res: httpx.Response) -> dict[str, Any] | None:
    try:
        usage = res.json().get("usage")
    except (ValueError, AttributeError):
        return None
    return usage if isinstance(usage, dict) else None


def _reply_text(res: httpx.Response) -> str:
    try:
        choice = res.json()["choices"][0]
        content = choice["message"]["content"]
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise AIBadReplyError(
            f"Unexpected response from the AI provider: {res.text[:ERROR_TEXT_PREVIEW_CHARS]}"
        ) from exc
    if choice.get("finish_reason") == FINISH_REASON_CUT_OFF:
        # Never use (or cache) a half-written reply.
        raise AIReplyCutOffError(
            "The AI's reply was cut off at the model's output limit (finish_reason 'length', "
            f"{len(content or '')} characters received). Raise LLM_MAX_OUTPUT_TOKENS or use a model with a "
            "larger output limit."
        )
    if content is None:
        return ""
    if not isinstance(content, str):
        raise AIBadReplyError(
            f"Unexpected response from the AI provider: content is {type(content).__name__}"
        )
    return content


def complete_json(
    client: LLMClient, messages: list[Message], temperature: float = 0.3, *, max_tokens: int | None = None
) -> dict[str, Any]:
    """Ask for a JSON object and parse it, tolerating text around it. Tries twice: again as is after
    invalid JSON, or asking for a shorter reply after one cut off at the output limit."""
    last_error: Exception | None = None
    options = {"max_tokens": max_tokens} if max_tokens else {}
    for attempt in range(JSON_PARSE_ATTEMPTS):
        is_last_attempt = attempt == JSON_PARSE_ATTEMPTS - 1
        try:
            raw = client.complete(messages, json_output=True, temperature=temperature, **options)
        except AIReplyCutOffError:
            if is_last_attempt:
                raise
            logger.info("AI JSON reply was cut off at the output limit; asking for a shorter one")
            messages = ask_for_shorter_reply(messages)
            continue
        try:
            return parse_json_object(raw)
        except ValueError as exc:
            last_error = exc
    raise AIBadReplyError(f"AI returned invalid JSON: {last_error}")


def complete_text(client: LLMClient, messages: list[Message], *, temperature: float) -> str:
    """A plain-text reply. One cut off at the output limit is asked for again, more briefly, once."""
    try:
        return client.complete(messages, temperature=temperature)
    except AIReplyCutOffError:
        logger.info("AI reply was cut off at the output limit; asking for a shorter one")
        return client.complete(ask_for_shorter_reply(messages), temperature=temperature)


def ask_for_shorter_reply(messages: list[Message]) -> list[Message]:
    """The same conversation with SHORTER_REPLY_NOTE added to the system prompt (or as a system prompt).
    The note never goes into a user message, which can hold the learner's untrusted text."""
    if messages and messages[0]["role"] == "system":
        first = messages[0]
        return [{**first, "content": f"{first['content']}\n\n{SHORTER_REPLY_NOTE}"}, *messages[1:]]
    return [{"role": "system", "content": SHORTER_REPLY_NOTE}, *messages]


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


def model_used(llm: LLMClient) -> str:
    """The model that wrote the last reply (a fallback model when the main one was busy)."""
    return getattr(llm, "last_model", None) or llm.model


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
        fallback_models=tuple(m.strip() for m in s.llm_fallback_models.split(",")),
        max_output_tokens=s.llm_max_output_tokens,
        reasoning_effort=s.llm_reasoning_effort,
    )
