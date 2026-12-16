"""Attempt lifecycle: abandoning, failed starts, concurrent requests and status codes."""

import pytest

from app.content.registry import get_registry
from app.core.config import get_settings
from app.core.errors import ConflictError
from app.models import InterviewSession, LessonVariant
from app.services import lessons
from app.services.interviews import answer_interview
from tests.conftest import FakeLLM, pass_assessment, start_interview

TOPIC = "/api/languages/alpha/topics/first"


# ---------------------------------------------------------------- abandoning assessments and challenges


@pytest.mark.parametrize("kind", ["assessments", "challenges"])
def test_abandoned_attempt_never_counts_and_cannot_be_submitted(client, kind):
    attempt = client.post(f"{TOPIC}/{kind}").json()
    abandoned = client.post(f"/api/{kind}/{attempt['id']}/abandon")
    assert abandoned.status_code == 200 and abandoned.json()["status"] == "abandoned"
    assert client.post(f"/api/{kind}/{attempt['id']}/abandon").status_code == 409

    body = (
        {"answers": [0] * 10} if kind == "assessments" else {"code": "", "tests_passed": 4, "tests_total": 4}
    )
    assert client.post(f"/api/{kind}/{attempt['id']}/submit", json=body).status_code == 409
    concept = client.get(TOPIC).json()["concept"]
    assert concept["assessment"]["attempts"] == 0 and concept["coding"]["attempts"] == 0


def test_abandoned_assessment_keeps_answer_keys_hidden(client):
    attempt = client.post(f"{TOPIC}/assessments").json()
    abandoned = client.post(f"/api/assessments/{attempt['id']}/abandon").json()
    assert all(q["correct_index"] is None for q in abandoned["questions"])


@pytest.mark.parametrize("kind", ["assessments", "challenges"])
def test_starting_a_new_attempt_abandons_the_unfinished_one(client, kind):
    first = client.post(f"{TOPIC}/{kind}").json()
    second = client.post(f"{TOPIC}/{kind}").json()
    statuses = {a["id"]: a["status"] for a in client.get(f"{TOPIC}/{kind}").json()}
    assert statuses == {first["id"]: "abandoned", second["id"]: "in_progress"}


def test_failed_start_does_not_abandon_the_unfinished_attempt(client, fake_llm):
    first = client.post(f"{TOPIC}/assessments").json()
    fake_llm.overrides["assessment"] = "{}"
    assert client.post(f"{TOPIC}/assessments").status_code == 502
    assert client.get(f"/api/assessments/{first['id']}").json()["status"] == "in_progress"


# ---------------------------------------------------------------- interviews


def test_failed_interview_start_leaves_nothing_behind(client, fake_llm):
    pass_assessment(client, "alpha", "first")
    fake_llm.overrides["question"] = ""
    res = client.post("/api/languages/alpha/interviews", json={"topic_ids": ["first"]})
    assert res.status_code == 502
    assert client.get("/api/languages/alpha/interviews").json() == []


def test_unknown_interview_topic_is_not_found(client):
    res = client.post("/api/languages/alpha/interviews", json={"topic_ids": ["nope"]})
    assert res.status_code == 404


@pytest.mark.parametrize("content", ["", "   ", "\n\t "])
def test_blank_interview_answer_is_rejected(client, content):
    pass_assessment(client, "alpha", "first")
    interview = start_interview(client, "alpha", ["first"])
    res = client.post(f"/api/interviews/{interview['id']}/answer", json={"content": content})
    assert res.status_code == 422
    assert len(client.get(f"/api/interviews/{interview['id']}").json()["turns"]) == 1


def test_interview_answer_is_stored_stripped(client):
    pass_assessment(client, "alpha", "first")
    interview = start_interview(client, "alpha", ["first"])
    res = client.post(f"/api/interviews/{interview['id']}/answer", json={"content": "  Answer.\n"}).json()
    assert res["turns"][1]["content"] == "Answer."


def test_concurrent_answers_to_the_same_question_conflict(client, session_factory, fake_llm):
    pass_assessment(client, "alpha", "first")
    interview_id = start_interview(client, "alpha", ["first"])["id"]
    track, settings = get_registry().get("alpha"), get_settings()

    with session_factory() as first_request, session_factory() as second_request:
        first = first_request.get(InterviewSession, interview_id)
        second = second_request.get(InterviewSession, interview_id)
        assert first.turns and second.turns  # both requests saw the same open question
        answer_interview(first_request, fake_llm, first, track, "First answer.", settings)
        with pytest.raises(ConflictError):
            answer_interview(second_request, fake_llm, second, track, "Second answer.", settings)

    turns = client.get(f"/api/interviews/{interview_id}").json()["turns"]
    assert [t["content"] for t in turns][:3] == ["Question 1?", "First answer.", "Question 2?"]


# ---------------------------------------------------------------- lessons


def test_concurrent_first_lesson_generation_returns_the_stored_lesson(client, session_factory):
    track = get_registry().get("alpha")

    class RacingLLM(FakeLLM):
        """Another request stores the lesson while this one waits for the AI."""

        def complete(self, messages, **kwargs):
            with session_factory() as other_request:
                other_request.add(
                    LessonVariant(
                        language_id="alpha",
                        topic_id="first",
                        audience="intermediate",
                        content="Theirs.",
                        model="x",
                    )
                )
                other_request.commit()
            return "Mine."

    with session_factory() as db:
        lesson = lessons.get_lesson(db, RacingLLM(), track, track.require_topic("first"))
    assert lesson.content == "Theirs."


def test_regenerating_an_authored_lesson_keeps_it(client, content_dir, fake_llm):
    (content_dir / "alpha" / "lessons").mkdir()
    (content_dir / "alpha" / "lessons" / "first.md").write_text("Hand written.")
    res = client.post(f"{TOPIC}/lesson/regenerate").json()
    assert res == {"content": "Hand written.", "source": "authored"}
    assert "lesson" not in fake_llm.calls


def test_lesson_get_ignores_the_old_refresh_parameter(client, fake_llm):
    client.get(f"{TOPIC}/lesson")
    client.get(f"{TOPIC}/lesson", params={"refresh": True})
    assert fake_llm.calls.count("lesson") == 1
