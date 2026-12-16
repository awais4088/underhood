"""The OpenAI-compatible client: JSON extraction, retries and malformed responses."""

import json

import httpx
import pytest

from app.ai.client import (
    SHORTER_REPLY_NOTE,
    AIError,
    AIKeyRejectedError,
    AIRateLimitedError,
    AIReplyCutOffError,
    AITimeoutError,
    AIUnreachableError,
    OpenAICompatibleClient,
    complete_json,
    parse_json_object,
)

MESSAGES = [{"role": "user", "content": "Hi"}]


def reply(content) -> httpx.Response:
    return httpx.Response(200, json={"choices": [{"message": {"content": content}}]})


class Provider:
    """A scripted provider: returns the given responses in order and records requests."""

    def __init__(self, *responses: httpx.Response) -> None:
        self.responses = list(responses)
        self.requests: list[dict] = []
        self.sleeps: list[float] = []

    def client(self, max_retries: int = 2, fallback_models: tuple[str, ...] = ()) -> OpenAICompatibleClient:
        transport = httpx.MockTransport(self._handle)
        return OpenAICompatibleClient(
            "https://ai.test/v1",
            "key",
            "model",
            timeout=1,
            max_retries=max_retries,
            fallback_models=fallback_models,
            backoff_seconds=0.5,
            http=httpx.Client(transport=transport),
            sleep=self.sleeps.append,
        )

    def _handle(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(json.loads(request.content))
        return self.responses.pop(0)


# ---------------------------------------------------------------- JSON extraction


@pytest.mark.parametrize(
    "raw",
    [
        '{"a": 1}',
        '```json\n{"a": 1}\n```',
        'Here you go:\n```json\n{"a": 1}\n```\nHope that helps!',
        'Sure! {"a": 1} is the answer.',
        'Note {not json} then {"a": 1, "b": {"c": "}"}} trailing',
    ],
)
def test_json_object_is_found_anywhere_in_the_reply(raw):
    assert parse_json_object(raw)["a"] == 1


@pytest.mark.parametrize("raw", ["no json here", "[1, 2]", "```\n[1]\n```"])
def test_reply_without_a_json_object_is_rejected(raw):
    with pytest.raises(ValueError):
        parse_json_object(raw)


def test_complete_json_retries_once_then_fails():
    provider = Provider(reply("nope"), reply("still nope"))
    with pytest.raises(AIError, match="invalid JSON"):
        complete_json(provider.client(), MESSAGES)
    assert len(provider.requests) == 2


# ---------------------------------------------------------------- HTTP behavior


def test_retries_rate_limits_and_server_errors_with_backoff():
    provider = Provider(httpx.Response(429), httpx.Response(503), reply("ok"))
    assert provider.client().complete(MESSAGES) == "ok"
    assert provider.sleeps == [0.5, 1.0]


def test_waits_as_long_as_the_retry_after_header_asks():
    provider = Provider(httpx.Response(429, headers={"Retry-After": "7"}), reply("ok"))
    assert provider.client().complete(MESSAGES) == "ok"
    assert provider.sleeps == [7.0]


def test_waits_as_long_as_the_error_text_asks():
    groq_style = '{"error": {"message": "Rate limit reached ... Please try again in 6.6975s."}}'
    provider = Provider(httpx.Response(429, text=groq_style), reply("ok"))
    assert provider.client().complete(MESSAGES) == "ok"
    assert provider.sleeps == [6.6975]


def test_requested_wait_is_capped():
    provider = Provider(httpx.Response(429, headers={"Retry-After": "3600"}), reply("ok"))
    client = provider.client()
    client.max_retry_wait_seconds = 20
    assert client.complete(MESSAGES) == "ok"
    assert provider.sleeps == [20]


def test_rate_limit_that_persists_gives_a_clear_message():
    provider = Provider(*[httpx.Response(429, text="slow down")] * 3)
    with pytest.raises(AIRateLimitedError, match="rate limit was reached"):
        provider.client(max_retries=2).complete(MESSAGES)


def test_reply_cut_off_at_the_output_limit_is_rejected():
    cut_off = httpx.Response(
        200,
        json={"choices": [{"message": {"content": "Modern engines (V8, Spider"}, "finish_reason": "length"}]},
    )
    with pytest.raises(AIReplyCutOffError, match="cut off"):
        Provider(cut_off).client().complete(MESSAGES)


def test_gives_up_after_max_retries():
    provider = Provider(*[httpx.Response(500, text="boom")] * 3)
    with pytest.raises(AIError, match="500"):
        provider.client(max_retries=2).complete(MESSAGES)
    assert len(provider.requests) == 3


def test_client_errors_are_not_retried():
    provider = Provider(httpx.Response(401, text="bad key"))
    with pytest.raises(AIError, match="401"):
        provider.client().complete(MESSAGES)
    assert len(provider.requests) == 1


def test_bad_request_with_json_mode_retries_without_response_format():
    provider = Provider(httpx.Response(400, text="response_format unsupported"), reply('{"a": 1}'))
    assert provider.client().complete(MESSAGES, json_output=True) == '{"a": 1}'
    assert "response_format" in provider.requests[0]
    assert "response_format" not in provider.requests[1]


def test_bad_request_without_json_mode_fails():
    provider = Provider(httpx.Response(400, text="bad"))
    with pytest.raises(AIError, match="400"):
        provider.client().complete(MESSAGES)


@pytest.mark.parametrize(
    "body",
    [
        {"choices": None},
        {"choices": []},
        {"choices": [{"message": None}]},
        {"choices": [{"message": {"content": [1]}}]},
    ],
)
def test_malformed_provider_response_is_an_ai_error(body):
    provider = Provider(httpx.Response(200, json=body))
    with pytest.raises(AIError, match="Unexpected response"):
        provider.client().complete(MESSAGES)


def test_null_content_is_an_empty_reply():
    assert Provider(reply(None)).client().complete(MESSAGES) == ""


def test_optional_output_cap_and_reasoning_effort_are_sent_only_when_set():
    sent = []

    def handler(request):
        sent.append(json.loads(request.content))
        return httpx.Response(
            200, json={"choices": [{"message": {"content": "ok"}, "finish_reason": "stop"}]}
        )

    http = httpx.Client(transport=httpx.MockTransport(handler))
    OpenAICompatibleClient("https://ai.test/v1", "key", "model", 1, http=http).complete(MESSAGES)
    OpenAICompatibleClient(
        "https://ai.test/v1", "key", "model", 1, max_output_tokens=4000, reasoning_effort="low", http=http
    ).complete(MESSAGES)
    assert "max_tokens" not in sent[0] and "reasoning_effort" not in sent[0]
    assert sent[1]["max_tokens"] == 4000 and sent[1]["reasoning_effort"] == "low"


def test_rejected_key_timeout_and_unreachable_have_their_own_errors():
    assert isinstance(_error_for(Provider(httpx.Response(401, text="bad key"))), AIKeyRejectedError)

    def raise_(exc):
        def handler(request):
            raise exc

        http = httpx.Client(transport=httpx.MockTransport(handler))
        return OpenAICompatibleClient("https://ai.test/v1", "key", "model", 1, http=http)

    with pytest.raises(AITimeoutError):
        raise_(httpx.ReadTimeout("slow")).complete(MESSAGES)
    with pytest.raises(AIUnreachableError):
        raise_(httpx.ConnectError("refused")).complete(MESSAGES)


def test_cut_off_json_reply_is_asked_for_again_more_briefly():
    cut_off = httpx.Response(
        200, json={"choices": [{"message": {"content": '{"a":'}, "finish_reason": "length"}]}
    )
    provider = Provider(cut_off, reply('{"a": 1}'))
    messages = [{"role": "system", "content": "Be good."}, *MESSAGES]
    assert complete_json(provider.client(), messages) == {"a": 1}
    assert SHORTER_REPLY_NOTE not in provider.requests[0]["messages"][0]["content"]
    assert SHORTER_REPLY_NOTE in provider.requests[1]["messages"][0]["content"]
    assert provider.requests[1]["messages"][1:] == MESSAGES  # the user's message is untouched


def _error_for(provider: Provider) -> Exception:
    with pytest.raises(AIError) as info:
        provider.client().complete(MESSAGES)
    return info.value


def test_a_rate_limited_model_hands_over_to_the_fallback_at_once():
    provider = Provider(httpx.Response(429, headers={"Retry-After": "30"}), reply("ok"))
    client = provider.client(fallback_models=("small-model",))
    assert client.complete(MESSAGES) == "ok"
    assert [r["model"] for r in provider.requests] == ["model", "small-model"]
    assert provider.sleeps == []  # no waiting when another model can answer
    assert client.last_model == "small-model"


def test_when_every_model_is_busy_it_waits_the_shortest_requested_time():
    provider = Provider(
        httpx.Response(429, headers={"Retry-After": "30"}),
        httpx.Response(429, headers={"Retry-After": "8"}),
        reply("ok"),
    )
    client = provider.client(fallback_models=("small-model",))
    assert client.complete(MESSAGES) == "ok"
    assert provider.sleeps == [8.0]
    assert [r["model"] for r in provider.requests] == ["model", "small-model", "model"]
    assert client.last_model == "model"


def test_preferring_the_main_model_waits_once_then_falls_back_instead_of_failing():
    provider = Provider(
        httpx.Response(429, headers={"Retry-After": "45"}),
        httpx.Response(429, headers={"Retry-After": "40"}),
        reply("ok"),
    )
    client = provider.client(fallback_models=("small-model",)).for_best_quality("high")
    assert client.complete(MESSAGES) == "ok"
    assert [r["model"] for r in provider.requests] == ["model", "model", "small-model"]
    assert provider.sleeps == [20.0]  # a short wait for the main model, never the full 45 s
    assert provider.requests[0]["reasoning_effort"] == "high"
    assert client.last_model == "small-model"


def test_preferring_the_main_model_uses_it_when_it_frees_up():
    provider = Provider(httpx.Response(429, headers={"Retry-After": "3"}), reply("ok"))
    client = provider.client(fallback_models=("small-model",)).for_best_quality("high")
    assert client.complete(MESSAGES) == "ok"
    assert [r["model"] for r in provider.requests] == ["model", "model"]
    assert client.last_model == "model"
