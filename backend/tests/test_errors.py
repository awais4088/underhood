"""Every error reaches the learner as {"detail": <plain words>, "code": <stable code>}; technical detail
stays in the server log. AI replies cut off at the output limit are retried before they become errors."""

import logging

import pytest
from fastapi.testclient import TestClient

from app.ai.client import (
    SHORTER_REPLY_NOTE,
    AIBadReplyError,
    AIError,
    AIKeyRejectedError,
    AINotConfiguredError,
    AIRateLimitedError,
    AIReplyCutOffError,
    AITimeoutError,
    AIUnreachableError,
)
from app.api.error_handlers import INVALID_REQUEST_MESSAGE, NOT_FOUND_MESSAGE, SERVER_ERROR_MESSAGE
from app.core.limits import MAX_MENTOR_QUESTION_CHARS
from tests.conftest import pass_assessment, start_interview

LESSON = "/api/languages/alpha/topics/first/lesson"
TECHNICAL = "provider said 500: <html>stack trace</html>"


# ---------------------------------------------------------------- AI errors


@pytest.mark.parametrize(
    ("error", "status", "code"),
    [
        (AIError, 502, "ai_error"),
        (AINotConfiguredError, 503, "ai_not_configured"),
        (AIKeyRejectedError, 503, "ai_key_rejected"),
        (AIRateLimitedError, 502, "ai_rate_limited"),
        (AIUnreachableError, 502, "ai_unreachable"),
        (AITimeoutError, 502, "ai_timeout"),
        (AIReplyCutOffError, 502, "ai_reply_too_long"),
        (AIBadReplyError, 502, "ai_bad_reply"),
    ],
)
def test_ai_errors_are_friendly_and_logged(client, fake_llm, monkeypatch, caplog, error, status, code):
    def fail(*_args, **_kwargs):
        raise error(TECHNICAL)

    monkeypatch.setattr(fake_llm, "complete", fail)
    with caplog.at_level(logging.WARNING, logger="app.api.error_handlers"):
        res = client.get(LESSON)
    assert res.status_code == status
    assert res.json() == {"code": code, "detail": error.user_message}
    assert TECHNICAL in caplog.text  # the technical detail is in the log, not the response


def test_ai_messages_follow_the_style_rules():
    errors = [AIError, AINotConfiguredError, AIKeyRejectedError, AIRateLimitedError, AIUnreachableError]
    errors += [AITimeoutError, AIReplyCutOffError, AIBadReplyError]
    for error in errors:
        message = error.user_message
        assert message.count(". ") <= 1, message  # at most two sentences
        for jargon in ("502", "output limit", "model", "payload", "JSON", "provider"):
            assert jargon not in message, (error, jargon)


# ---------------------------------------------------------------- app errors


def test_unknown_track_and_topic_are_friendly_not_found(client):
    for url in ("/api/languages/nope", "/api/languages/alpha/topics/nope"):
        res = client.get(url)
        assert res.status_code == 404
        assert res.json()["code"] == "not_found"
        assert "nope" not in res.json()["detail"] and "couldn't find" in res.json()["detail"]


def test_record_not_found_uses_the_ui_word(client):
    res = client.get("/api/assessments/999")
    assert res.json() == {
        "code": "not_found",
        "detail": "We couldn't find that quiz. It may have been removed.",
    }


def test_locked_topic_has_its_own_code(client):
    res = client.post("/api/languages/alpha/topics/third/assessments")
    assert res.status_code == 403
    assert res.json()["code"] == "locked"
    assert res.json()["detail"] == "Complete \u201cFirst Topic\u201d first to unlock this topic."


def test_finished_interview_is_a_conflict_in_plain_words(client):
    pass_assessment(client, "alpha", "first")
    interview = start_interview(client, "alpha", ["first"])
    client.post(f"/api/interviews/{interview['id']}/abandon")
    res = client.post(f"/api/interviews/{interview['id']}/answer", json={"content": "Answer."})
    assert res.status_code == 409
    assert res.json() == {
        "code": "conflict",
        "detail": "This interview has already ended. Start a new one to keep practicing.",
    }


def test_unknown_api_route_is_friendly(client):
    res = client.get("/api/nothing-here")
    assert res.status_code == 404
    assert res.json() == {"code": "not_found", "detail": NOT_FOUND_MESSAGE}


def test_unexpected_errors_are_friendly_500s(client, fake_llm, monkeypatch):
    def crash(*_args, **_kwargs):
        raise RuntimeError("database exploded")

    monkeypatch.setattr(fake_llm, "complete", crash)
    res = TestClient(client.app, raise_server_exceptions=False, headers=client.headers).get(LESSON)
    assert res.status_code == 500
    assert res.json() == {"code": "server_error", "detail": SERVER_ERROR_MESSAGE}


# ---------------------------------------------------------------- request validation (422)


def test_validation_errors_get_a_friendly_detail_and_keep_field_info(client):
    res = client.post("/api/languages/alpha/mentor", json={"messages": "not a list"})
    assert res.status_code == 422
    body = res.json()
    assert body["code"] == "invalid_request" and body["detail"] == INVALID_REQUEST_MESSAGE
    assert body["errors"][0]["loc"] == ["body", "messages"]
    assert "input" not in body["errors"][0]


def test_our_own_validator_messages_are_shown(client):
    too_long = {"messages": [{"role": "user", "content": "x" * (MAX_MENTOR_QUESTION_CHARS + 1)}]}
    res = client.post("/api/languages/alpha/mentor", json=too_long)
    assert res.status_code == 422
    assert res.json()["detail"] == "Your message is too long. Shorten it to 1,000 characters or fewer."


def test_empty_interview_answer_asks_for_text(client):
    pass_assessment(client, "alpha", "first")
    interview = start_interview(client, "alpha", ["first"])
    res = client.post(f"/api/interviews/{interview['id']}/answer", json={"content": "   "})
    assert res.status_code == 422
    assert res.json()["detail"] == "That's empty. Write something first, then try again."


# ---------------------------------------------------------------- replies cut off at the output limit


def test_cut_off_lesson_is_rewritten_condensed_without_an_error(client, fake_llm):
    fake_llm.cut_offs["lesson"] = 1
    res = client.get(LESSON)
    assert res.status_code == 200, res.text
    assert res.json()["content"].startswith("## Why it matters")
    assert fake_llm.calls == ["lesson", "lesson"]
    assert "condensed lesson" not in fake_llm.calls_messages[0][-1]["content"]
    assert "condensed lesson" in fake_llm.calls_messages[1][-1]["content"]


def test_lesson_cut_off_twice_is_a_friendly_error_and_not_cached(client, fake_llm):
    fake_llm.cut_offs["lesson"] = 2
    res = client.get(LESSON)
    assert res.status_code == 502
    assert res.json() == {
        "code": "ai_reply_too_long",
        "detail": "This took the AI too long to write. Try again.",
    }
    assert client.get(LESSON).status_code == 200  # nothing half-written was cached


def test_cut_off_quiz_is_asked_again_more_briefly(client, fake_llm):
    fake_llm.cut_offs["assessment"] = 1
    res = client.post("/api/languages/alpha/topics/first/assessments")
    assert res.status_code == 201, res.text
    assert SHORTER_REPLY_NOTE not in fake_llm.calls_messages[0][0]["content"]
    assert SHORTER_REPLY_NOTE in fake_llm.calls_messages[1][0]["content"]


def test_quiz_cut_off_twice_is_a_friendly_error(client, fake_llm):
    fake_llm.cut_offs["assessment"] = 2
    res = client.post("/api/languages/alpha/topics/first/assessments")
    assert res.status_code == 502
    assert res.json()["code"] == "ai_reply_too_long"


def test_cut_off_mentor_and_interviewer_replies_are_asked_again_briefly(client, fake_llm):
    fake_llm.cut_offs["mentor"] = 1
    res = client.post("/api/languages/alpha/mentor", json={"messages": [{"role": "user", "content": "Hi"}]})
    assert res.status_code == 200 and res.json()["content"] == "Mentor reply."
    assert SHORTER_REPLY_NOTE in fake_llm.last_messages[0]["content"]

    pass_assessment(client, "alpha", "first")
    fake_llm.cut_offs["question"] = 1
    interview = start_interview(client, "alpha", ["first"])
    assert interview["turns"][0]["content"] == "Question 1?"
