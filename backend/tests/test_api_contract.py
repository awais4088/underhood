"""Response fields, timestamps, input limits and the mentor request rules."""

from datetime import datetime, timedelta

from app.core.limits import (
    MAX_ASSESSMENT_ANSWERS,
    MAX_MENTOR_MESSAGE_CHARS,
    MAX_MENTOR_MESSAGES,
    MAX_MENTOR_QUESTION_CHARS,
    MAX_SHORT_ANSWER_CHARS,
    MENTOR_HISTORY_MESSAGES,
)
from tests.conftest import pass_assessment, start_interview

TOPIC = "/api/languages/alpha/topics/first"
MENTOR = "/api/languages/alpha/mentor"


def user(content="Hi") -> dict:
    return {"role": "user", "content": content}


def assistant(content="Hello") -> dict:
    return {"role": "assistant", "content": content}


# ---------------------------------------------------------------- response fields


def test_language_summary_includes_thresholds(client):
    for body in [client.get("/api/languages").json()[0], client.get("/api/languages/alpha").json()]:
        assert body["pass_threshold"] == 90.0
        assert body["interview_ready_threshold"] == 80.0


def test_topic_detail_includes_track_and_module_category(client):
    topic = client.get(TOPIC).json()
    assert topic["track_name"] == "Alpha Engineering"
    assert topic["module_category"] == "foundations"
    assert topic["equivalents"] == []  # not an aligned (OOP/DSA) module


def test_aligned_topic_lists_its_equivalents_in_other_languages(client, content_dir):
    for lang in ["alpha", "beta"]:
        path = content_dir / lang / "curriculum.yaml"
        path.write_text(path.read_text().replace("category: internals", "category: oop"))
    topic = client.get("/api/languages/alpha/topics/third").json()
    assert topic["module_category"] == "oop"
    assert topic["equivalents"] == [
        {"language_id": "beta", "language_name": "Beta", "topic_id": "third", "title": "Third Topic"}
    ]


# ---------------------------------------------------------------- timestamps


def utc_offset(timestamp: str) -> timedelta | None:
    return datetime.fromisoformat(timestamp).utcoffset()


def test_timestamps_are_utc_on_create_and_on_read(client):
    created = client.post(f"{TOPIC}/assessments").json()
    read = client.get(f"/api/assessments/{created['id']}").json()
    assert read["created_at"] == created["created_at"]
    assert utc_offset(read["created_at"]) == timedelta(0)


def test_interview_turn_timestamps_are_utc_on_read(client):
    pass_assessment(client, "alpha", "first")
    created = start_interview(client, "alpha", ["first"])
    read = client.get(f"/api/interviews/{created['id']}").json()
    assert read["turns"][0]["created_at"] == created["turns"][0]["created_at"]
    assert utc_offset(read["turns"][0]["created_at"]) == timedelta(0)


# ---------------------------------------------------------------- input limits and status codes


def test_assessment_answers_are_limited(client):
    attempt = client.post(f"{TOPIC}/assessments").json()
    url = f"/api/assessments/{attempt['id']}/submit"
    too_many = [0] * (MAX_ASSESSMENT_ANSWERS + 1)
    assert client.post(url, json={"answers": too_many}).status_code == 422
    too_long = [0] * 9 + ["x" * (MAX_SHORT_ANSWER_CHARS + 1)]
    assert client.post(url, json={"answers": too_long}).status_code == 422


def test_wrong_number_of_answers_is_unprocessable(client):
    attempt = client.post(f"{TOPIC}/assessments").json()
    res = client.post(f"/api/assessments/{attempt['id']}/submit", json={"answers": [0, 0]})
    assert res.status_code == 422
    assert res.json() == {
        "code": "invalid_request",
        "detail": "Some answers didn't come through. Reload the page and submit again.",
    }


def test_mentor_message_count_is_limited(client):
    messages = [user(), assistant()] * (MAX_MENTOR_MESSAGES // 2) + [user()]
    assert client.post(MENTOR, json={"messages": messages}).status_code == 422


# ---------------------------------------------------------------- mentor history


def test_mentor_requires_the_last_message_from_the_user(client):
    assert client.post(MENTOR, json={"messages": [user(), assistant()]}).status_code == 422


def test_mentor_history_starts_with_a_user_message_after_truncation(client, fake_llm):
    # Oldest first: one assistant message that will become the first kept message.
    messages = [user("old"), *([assistant("a"), user("u")] * (MENTOR_HISTORY_MESSAGES // 2))]
    assert client.post(MENTOR, json={"messages": messages}).status_code == 200
    sent = fake_llm.last_messages[1:]  # after the system prompt
    assert sent[0]["role"] == "user" and sent[-1]["role"] == "user"
    assert len(sent) == MENTOR_HISTORY_MESSAGES - 1


def test_long_assistant_messages_are_truncated_not_rejected(client, fake_llm):
    long_reply = "x" * (MAX_MENTOR_MESSAGE_CHARS + 500)
    res = client.post(MENTOR, json={"messages": [user(), assistant(long_reply), user("More?")]})
    assert res.status_code == 200
    assert len(fake_llm.last_messages[2]["content"]) == MAX_MENTOR_MESSAGE_CHARS


def test_long_user_messages_are_rejected(client):
    res = client.post(MENTOR, json={"messages": [user("x" * (MAX_MENTOR_QUESTION_CHARS + 1))]})
    assert res.status_code == 422


def test_mentor_unknown_topic_is_not_found(client):
    res = client.post(MENTOR, json={"topic_id": "nope", "messages": [user()]})
    assert res.status_code == 404
