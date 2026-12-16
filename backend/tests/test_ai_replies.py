"""Malformed or incomplete AI replies are rejected with 502 before anything is stored,
and harmless variations are coerced, so a record never breaks later reads."""

import json

import pytest

from app.ai.client import AIBadReplyError, AIRateLimitedError
from app.ai.prompts import COMPETENCIES
from tests.conftest import answer_all_questions, pass_assessment, start_interview

LANG_TOPIC = "/api/languages/alpha/topics/first"


def assert_ai_error(res) -> None:
    """An unusable AI reply: a 502 with a friendly message, never the technical reason."""
    assert res.status_code == 502, res.text
    assert res.json() == {"code": "ai_bad_reply", "detail": AIBadReplyError.user_message}


def question(**fields) -> dict:
    base = {
        "type": "short_answer",
        "kind": "concept",
        "prompt": "Explain.",
        "code": None,
        "rubric": "Key points.",
        "explanation": "Model.",
    }
    return {**base, **fields}


def multiple_choice(**fields) -> dict:
    base = {"type": "multiple_choice", "prompt": "Pick.", "options": ["a", "b"], "correct_index": 0}
    return {**base, **fields}


def evaluation(**fields) -> str:
    base = {"competencies": dict.fromkeys(COMPETENCIES, 80), "topic_scores": [], "summary": "ok"}
    return json.dumps({**base, **fields})


# ---------------------------------------------------------------- assessments


@pytest.mark.parametrize("questions", [None, "not a list", {"q": 1}])
def test_assessment_without_a_question_list_is_an_ai_error(client, fake_llm, questions):
    fake_llm.overrides["assessment"] = json.dumps({"questions": questions})
    assert_ai_error(client.post(f"{LANG_TOPIC}/assessments"))
    assert client.get(f"{LANG_TOPIC}/assessments").json() == []


def test_assessment_text_fields_are_coerced_and_readable(client, fake_llm):
    questions = [question(code=["line 1", "line 2"], explanation=None, kind=None)] * 4 + [
        multiple_choice(options=[1, 2], correct_index="1"),
        multiple_choice(correct_index=5),  # dropped: no such option
        "not a question",  # dropped
    ]
    fake_llm.overrides["assessment"] = json.dumps({"questions": questions})
    created = client.post(f"{LANG_TOPIC}/assessments").json()
    assert len(created["questions"]) == 5
    assert created["questions"][0]["code"] == "line 1\nline 2"
    assert created["questions"][0]["kind"] == "concept"
    assert created["questions"][4]["options"] == ["1", "2"]
    assert client.get(f"/api/assessments/{created['id']}").status_code == 200

    answers = ["An answer."] * 4 + [1]
    done = client.post(f"/api/assessments/{created['id']}/submit", json={"answers": answers}).json()
    assert done["questions"][4]["correct_index"] == 1 and done["score"] == 100


def submit_short_answers(client) -> tuple[dict, list]:
    attempt = client.post(f"{LANG_TOPIC}/assessments").json()
    answers = [0 if q["type"] == "multiple_choice" else "An answer." for q in attempt["questions"]]
    return attempt, answers


def short_answer_indices(attempt: dict) -> list[int]:
    return [i for i, q in enumerate(attempt["questions"]) if q["type"] == "short_answer"]


def test_grader_feedback_as_list_and_index_as_string_are_coerced(client, fake_llm):
    attempt, answers = submit_short_answers(client)
    grades = [
        {"index": str(i), "score": "1", "feedback": ["Good.", "Complete."]}
        for i in short_answer_indices(attempt)
    ]
    fake_llm.overrides["grading"] = json.dumps({"grades": grades})
    res = client.post(f"/api/assessments/{attempt['id']}/submit", json={"answers": answers})
    assert res.status_code == 200, res.text
    assert res.json()["score"] == 100
    assert res.json()["results"][short_answer_indices(attempt)[0]]["feedback"] == "Good.\nComplete."
    assert client.get(f"/api/assessments/{attempt['id']}").status_code == 200


@pytest.mark.parametrize(
    "grades",
    [
        "missing one",  # replaced below: every short answer but the last is graded
        ["not a dict"],
        None,
        [{"index": "first", "score": 1}],
    ],
)
def test_incomplete_grading_is_an_ai_error_and_can_be_retried(client, fake_llm, grades):
    attempt, answers = submit_short_answers(client)
    if grades == "missing one":
        grades = [{"index": i, "score": 1, "feedback": "ok"} for i in short_answer_indices(attempt)[:-1]]
    fake_llm.overrides["grading"] = json.dumps({"grades": grades})
    url = f"/api/assessments/{attempt['id']}/submit"
    assert_ai_error(client.post(url, json={"answers": answers}))
    assert client.get(f"/api/assessments/{attempt['id']}").json()["status"] == "in_progress"

    del fake_llm.overrides["grading"]
    assert client.post(url, json={"answers": answers}).json()["status"] == "completed"


# ---------------------------------------------------------------- challenges


@pytest.mark.parametrize(
    "fields",
    [
        {"tests": None},
        {"tests": []},
        {"tests": [{"args": "not a list", "expected": 1}]},
        {"function_name": ""},
        {"starter_code": None},
        {"hints": {"not": "a list"}},
    ],
)
def test_unusable_challenge_is_an_ai_error(client, fake_llm, fields):
    base = {"function_name": "f", "starter_code": "def f(): pass", "tests": [{"args": [], "expected": 1}]}
    fake_llm.overrides["challenge"] = json.dumps({**base, **fields})
    assert_ai_error(client.post(f"{LANG_TOPIC}/challenges"))
    assert client.get(f"{LANG_TOPIC}/challenges").json() == []


def test_challenge_hints_null_or_string_are_coerced(client, fake_llm):
    base = {"function_name": "f", "starter_code": "def f(): pass", "tests": [{"args": [], "expected": None}]}
    for hints, expected in [(None, []), ("One hint.", ["One hint."])]:
        fake_llm.overrides["challenge"] = json.dumps({**base, "hints": hints, "title": None})
        created = client.post(f"{LANG_TOPIC}/challenges").json()
        assert created["challenge"]["hints"] == expected
        assert created["challenge"]["title"] == "First Topic"  # falls back to the topic title
        assert client.get(f"/api/challenges/{created['id']}").status_code == 200


# ---------------------------------------------------------------- interviews


def interview_awaiting_evaluation(client, fake_llm, topic_ids=("first",)) -> dict:
    """An interview whose last answer is saved but whose evaluation failed."""
    for topic_id in topic_ids:
        pass_assessment(client, "alpha", topic_id)
    interview = start_interview(client, "alpha", list(topic_ids))
    url = f"/api/interviews/{interview['id']}/answer"
    for _ in range(interview["max_questions"] - 1):
        interview = client.post(url, json={"content": "Answer."}).json()
    assert_ai_error(client.post(url, json={"content": "Last answer."}))
    return client.get(f"/api/interviews/{interview['id']}").json()


@pytest.mark.parametrize(
    "reply",
    [
        evaluation(competencies=list(COMPETENCIES)),
        evaluation(competencies={**dict.fromkeys(COMPETENCIES, 80), "tradeoffs": "85/100"}),
        evaluation(competencies={k: 80 for k in list(COMPETENCIES)[:-1]}),
        evaluation(ideal_answers="not a list"),
    ],
)
def test_bad_evaluation_keeps_interview_in_progress_until_continue(client, fake_llm, reply):
    fake_llm.overrides["evaluation"] = reply
    interview = interview_awaiting_evaluation(client, fake_llm)
    assert interview["status"] == "in_progress" and interview["evaluation"] is None
    assert client.get("/api/languages/alpha/topics/first").json()["concept"]["interview"]["attempts"] == 0

    del fake_llm.overrides["evaluation"]
    done = client.post(f"/api/interviews/{interview['id']}/continue").json()
    assert done["status"] == "completed" and done["score"] == 85.0


def test_competency_scores_given_as_numeric_strings_are_accepted(client, fake_llm):
    fake_llm.overrides["evaluation"] = evaluation(
        competencies=dict.fromkeys(COMPETENCIES, "70"), strengths=None, recommendations="Practice."
    )
    pass_assessment(client, "alpha", "first")
    done = answer_all_questions(client, start_interview(client, "alpha", ["first"]))
    assert done["score"] == 70.0
    assert done["evaluation"]["strengths"] == [] and done["evaluation"]["recommendations"] == ["Practice."]


def test_multi_concept_evaluation_must_score_every_concept(client, fake_llm):
    fake_llm.overrides["evaluation"] = evaluation(topic_scores=[{"topic_id": "first", "score": 90}])
    interview = interview_awaiting_evaluation(client, fake_llm, topic_ids=("first", "second"))
    assert interview["status"] == "in_progress"


def test_empty_interviewer_question_is_an_ai_error_and_never_stored(client, fake_llm):
    pass_assessment(client, "alpha", "first")
    interview = start_interview(client, "alpha", ["first"])
    fake_llm.overrides["question"] = "   "
    assert_ai_error(client.post(f"/api/interviews/{interview['id']}/answer", json={"content": "Answer."}))
    turns = client.get(f"/api/interviews/{interview['id']}").json()["turns"]
    assert [t["role"] for t in turns] == ["interviewer", "candidate"]


def test_empty_lesson_is_an_ai_error_and_not_cached(client, fake_llm):
    fake_llm.overrides["lesson"] = "\n \n"
    assert_ai_error(client.get(f"{LANG_TOPIC}/lesson"))
    del fake_llm.overrides["lesson"]
    assert client.get(f"{LANG_TOPIC}/lesson").json()["content"].startswith("## Why it matters")


def test_empty_mentor_reply_is_an_ai_error(client, fake_llm):
    fake_llm.overrides["mentor"] = ""
    res = client.post("/api/languages/alpha/mentor", json={"messages": [{"role": "user", "content": "Hi"}]})
    assert_ai_error(res)


def test_rate_limit_has_its_own_error_code(client, fake_llm, monkeypatch):
    def rate_limited(*_args, **_kwargs):
        raise AIRateLimitedError("The AI provider's rate limit was reached.")

    monkeypatch.setattr(fake_llm, "complete", rate_limited)
    res = client.post(f"{LANG_TOPIC}/assessments")
    assert res.status_code == 502
    assert res.json()["code"] == "ai_rate_limited"
