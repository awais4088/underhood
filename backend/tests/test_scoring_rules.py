"""Scoring rules applied to stored attempts: pass checks, removed topics, readiness bands."""

from app.core.config import get_settings
from app.core.db import utcnow
from app.models import AssessmentAttempt, AttemptStatus, InterviewSession
from tests.conftest import MC_COUNT, SHORT_COUNT, answer_all_questions, pass_assessment, start_interview

USER_ID = 1  # the `client` fixture's account, the first one created (tests/conftest.py)


def category(client, name: str) -> dict:
    categories = client.get("/api/languages/alpha/evaluation").json()["categories"]
    return next(c for c in categories if c["category"] == name)


def test_pass_check_uses_the_unrounded_score(client, fake_llm):
    # (7 + 3 x 0.66533) / 10 = 89.96%, which rounds to 90.0 but is below the 90% threshold.
    fake_llm.short_answer_score = 0.66533
    attempt = client.post("/api/languages/alpha/topics/first/assessments").json()
    answers = [0] * MC_COUNT + ["An answer."] * SHORT_COUNT
    res = client.post(f"/api/assessments/{attempt['id']}/submit", json={"answers": answers}).json()
    assert res["score"] == 90.0
    assert res["passed"] is False


def test_attempts_for_topics_removed_from_the_curriculum_do_not_count(client, session_factory):
    with session_factory() as db:
        db.add(
            AssessmentAttempt(
                user_id=USER_ID,
                language_id="alpha",
                topic_id="removed",
                status=AttemptStatus.completed,
                questions=[],
                score=0.0,
                passed=False,
                completed_at=utcnow(),
            )
        )
        db.add(
            InterviewSession(
                user_id=USER_ID,
                language_id="alpha",
                topic_ids=["removed"],
                status=AttemptStatus.completed,
                max_questions=6,
                score=10.0,
                evaluation={"topic_scores": [{"topic_id": "removed", "score": 10.0}]},
                completed_at=utcnow(),
            )
        )
        db.commit()
    pass_assessment(client, "alpha", "first")
    assessments = category(client, "assessments")
    assert assessments["concepts_evaluated"] == 1 and assessments["score"] == 100
    assert category(client, "interviews")["score"] is None


def test_almost_ready_band_has_its_own_threshold(client, fake_llm, monkeypatch):
    monkeypatch.setenv("INTERVIEW_ALMOST_READY_THRESHOLD", "50")
    get_settings.cache_clear()
    fake_llm.competency_score = 60  # below the weak-area threshold (70), above almost-ready (50)
    pass_assessment(client, "alpha", "first")
    done = answer_all_questions(client, start_interview(client, "alpha", ["first"]))
    assert done["evaluation"]["readiness"] == "almost_ready"
