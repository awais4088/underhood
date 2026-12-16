from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.client import AIBadReplyError, LLMClient, complete_json
from app.ai.payloads import parse_grades, parse_questions
from app.ai.prompts import assessment_messages, grading_messages, question_kinds
from app.content.registry import LanguageTrack, TopicRef
from app.core.config import Settings
from app.core.db import utcnow
from app.core.errors import ValidationError
from app.core.learner import AIProfile
from app.models import AssessmentAttempt, AttemptStatus
from app.services.attempts import abandon, abandon_open_attempts, require_in_progress
from app.services.learners import save_snapshot, snapshot_for
from app.services.progress import build_track_state, require_unlocked
from app.services.scoring import round_score

PRIVATE_FIELDS = {"correct_index", "rubric", "explanation"}
MULTIPLE_CHOICE = "multiple_choice"

# A generated assessment is usable when at least this many questions are well-formed:
MIN_USABLE_QUESTIONS = 3
MIN_USABLE_SHARE = 0.5  # of the requested question count


def start_assessment(
    db: Session,
    llm: LLMClient,
    user_id: int,
    track: LanguageTrack,
    topic_id: str,
    settings: Settings,
    learner: AIProfile | None = None,
) -> AssessmentAttempt:
    """Generate a new assessment for the learner's current profile, which is kept with the attempt and
    used to grade it. Any unfinished assessment for the topic is abandoned."""
    concept = require_unlocked(build_track_state(db, user_id, track, settings), topic_id)
    questions = _generate_questions(llm, track, concept.ref, settings.assessment_question_count, learner)
    attempt = AssessmentAttempt(user_id=user_id, language_id=track.id, topic_id=topic_id, questions=questions)
    abandon_open_attempts(db, attempt)
    db.add(attempt)
    save_snapshot(db, attempt, learner)
    db.commit()
    return attempt


def _generate_questions(
    llm: LLMClient, track: LanguageTrack, ref: TopicRef, count: int, learner: AIProfile | None
) -> list[dict]:
    data = complete_json(llm, assessment_messages(track, ref, count, learner=learner))
    questions = parse_questions(data, question_kinds(ref))
    if len(questions) < max(MIN_USABLE_QUESTIONS, int(count * MIN_USABLE_SHARE)):
        raise AIBadReplyError(f"The AI produced only {len(questions)} usable questions out of {count}.")
    return questions


def public_questions(attempt: AssessmentAttempt) -> list[dict]:
    """Questions without answer keys, for an attempt that isn't completed."""
    return [{k: v for k, v in q.items() if k not in PRIVATE_FIELDS} for q in attempt.questions]


def submit_assessment(
    db: Session,
    llm: LLMClient,
    attempt: AssessmentAttempt,
    answers: list[Any],
    track: LanguageTrack,
    settings: Settings,
) -> AssessmentAttempt:
    """Grade and complete an attempt. If grading fails the attempt stays in progress,
    so the same answers can be submitted again."""
    require_in_progress(attempt)
    if len(answers) != len(attempt.questions):
        raise ValidationError("Some answers didn't come through. Reload the page and submit again.")
    ref = track.require_topic(attempt.topic_id)
    results = _grade(llm, track, ref, attempt.questions, answers, snapshot_for(db, attempt))

    raw_score = 100 * sum(r["score"] for r in results) / len(results)
    attempt.answers = answers
    attempt.results = results
    attempt.passed = raw_score >= settings.assessment_pass_threshold  # unrounded, so 89.96 fails 90
    attempt.score = round_score(raw_score)
    attempt.status = AttemptStatus.completed
    attempt.completed_at = utcnow()
    db.commit()
    return attempt


def abandon_assessment(db: Session, attempt: AssessmentAttempt) -> AssessmentAttempt:
    abandon(attempt)
    db.commit()
    return attempt


def _grade(
    llm: LLMClient,
    track: LanguageTrack,
    ref: TopicRef,
    questions: list[dict],
    answers: list[Any],
    learner: AIProfile | None,
) -> list[dict]:
    """One result per question: multiple choice and blank answers locally, the rest by the AI."""
    results: dict[int, dict] = {}
    to_grade: list[dict] = []
    for i, (question, answer) in enumerate(zip(questions, answers, strict=True)):
        if question["type"] == MULTIPLE_CHOICE:
            results[i] = _result(i, 1.0 if answer == question["correct_index"] else 0.0)
        elif not isinstance(answer, str) or not answer.strip():
            results[i] = _result(i, 0.0, "No answer given.")
        else:
            to_grade.append(_grading_item(i, question, answer))
    results.update(_grade_short_answers(llm, track, ref, to_grade, learner))
    return [results[i] for i in range(len(questions))]


def _grading_item(index: int, question: dict, answer: str) -> dict:
    return {
        "index": index,
        "question": question["prompt"],
        "code": question["code"],
        "rubric": question["rubric"],
        "answer": answer.strip(),
    }


def _grade_short_answers(
    llm: LLMClient, track: LanguageTrack, ref: TopicRef, items: list[dict], learner: AIProfile | None
) -> dict[int, dict]:
    if not items:
        return {}
    indices = [item["index"] for item in items]
    grades = parse_grades(complete_json(llm, grading_messages(track, ref, items, learner=learner)), indices)
    return {i: _result(i, grades[i].score, grades[i].feedback.strip() or None) for i in indices}


def _result(index: int, score: float, feedback: str | None = None) -> dict:
    return {"index": index, "score": score, "feedback": feedback}


def list_assessments(db: Session, user_id: int, language_id: str, topic_id: str) -> list[AssessmentAttempt]:
    """A topic's assessment attempts, newest first."""
    return list(
        db.scalars(
            select(AssessmentAttempt)
            .where(
                AssessmentAttempt.user_id == user_id,
                AssessmentAttempt.language_id == language_id,
                AssessmentAttempt.topic_id == topic_id,
            )
            .order_by(AssessmentAttempt.created_at.desc(), AssessmentAttempt.id.desc())
        )
    )
