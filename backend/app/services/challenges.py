"""Practice exercises ("challenges"), in the format the track's runner calls for
(PracticeFormat, from `editor.runner`):

- function: implement a function; the tests run in the browser and the result is reported.
- query: write SQL against a seeded database; the tests run in the browser (PGlite).
- review: a hands-on task with no runner (a Dockerfile, a workflow, commands...); the AI grades
  the answer against a hidden rubric on submit.

All three are ChallengeAttempt rows with the same lifecycle and count toward the coding
("Practice" in skill tracks) category. Only hands-on topics have practice.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.client import LLMClient, complete_json
from app.ai.payloads import parse_challenge, parse_query_challenge, parse_review_task, parse_task_review
from app.ai.prompts import (
    challenge_messages,
    query_challenge_messages,
    review_task_messages,
    task_review_messages,
)
from app.content.registry import LanguageTrack, TopicRef
from app.content.schemas import PracticeFormat
from app.core.config import Settings
from app.core.db import utcnow
from app.core.errors import ValidationError
from app.core.learner import AIProfile
from app.core.limits import MAX_TASK_ANSWER_CHARS
from app.models import AttemptStatus, ChallengeAttempt
from app.services.attempts import abandon, abandon_open_attempts, require_in_progress
from app.services.learners import save_snapshot, snapshot_for
from app.services.progress import build_track_state, require_unlocked
from app.services.scoring import round_score

CHALLENGE_TEMPERATURE = 0.6  # a little variety between generated challenges
REVIEW_TEMPERATURE = 0.2  # grading should be consistent

# Fields of a challenge that stay hidden until the attempt is completed.
PRIVATE_FIELDS = ("solution", "solution_explanation", "rubric", "reference_answer")
REVIEW_FIELD = "review"  # where an AI review is stored inside the challenge JSON


def challenge_format(attempt: ChallengeAttempt) -> PracticeFormat:
    """Challenges stored before formats existed are function challenges."""
    return PracticeFormat(attempt.challenge.get("format", PracticeFormat.function))


def start_challenge(
    db: Session,
    llm: LLMClient,
    user_id: int,
    track: LanguageTrack,
    topic_id: str,
    settings: Settings,
    learner: AIProfile | None = None,
) -> ChallengeAttempt:
    """Generate a new challenge for the learner's current profile, which is kept with the attempt (an AI
    review uses it). Any unfinished challenge for the topic is abandoned."""
    concept = require_unlocked(build_track_state(db, user_id, track, settings), topic_id)
    if not concept.ref.topic.hands_on:
        raise ValidationError(
            f"'{concept.ref.topic.title}' is a conceptual topic, so it has no practice exercises. "
            "Use its quiz and interviews instead."
        )
    attempt = ChallengeAttempt(
        user_id=user_id,
        language_id=track.id,
        topic_id=topic_id,
        challenge=_generate(llm, track, concept.ref, learner),
    )
    abandon_open_attempts(db, attempt)
    db.add(attempt)
    save_snapshot(db, attempt, learner)
    db.commit()
    return attempt


def _generate(llm: LLMClient, track: LanguageTrack, ref: TopicRef, learner: AIProfile | None) -> dict:
    practice_format = track.topic_practice_format(ref)
    if practice_format == PracticeFormat.query:
        spec = _generate_query_challenge(llm, track, ref, learner)
    elif practice_format == PracticeFormat.review:
        spec = _generate_review_task(llm, track, ref, learner)
    else:
        spec = _generate_function_challenge(llm, track, ref, learner)
    return {"format": practice_format.value, **spec}


def _complete(llm: LLMClient, messages: list) -> dict:
    return complete_json(llm, messages, temperature=CHALLENGE_TEMPERATURE)


def _generate_function_challenge(
    llm: LLMClient, track: LanguageTrack, ref: TopicRef, learner: AIProfile | None
) -> dict:
    reply = parse_challenge(_complete(llm, challenge_messages(track, ref, learner=learner)))
    return {
        "title": reply.title.strip() or ref.topic.title,
        "description": reply.description,
        "function_name": reply.function_name.strip(),
        "starter_code": reply.starter_code,
        "tests": [t.model_dump() for t in reply.tests],
        "hints": reply.hints,
        "solution_explanation": reply.solution_explanation,
    }


def _generate_query_challenge(
    llm: LLMClient, track: LanguageTrack, ref: TopicRef, learner: AIProfile | None
) -> dict:
    reply = parse_query_challenge(_complete(llm, query_challenge_messages(track, ref, learner=learner)))
    return {
        "title": reply.title.strip() or ref.topic.title,
        "description": reply.description,
        "setup_sql": reply.setup_sql,
        "starter_code": reply.starter_query,
        "ordered": reply.ordered,
        "tests": [t.model_dump() for t in reply.tests],
        "hints": reply.hints,
        "solution": reply.solution,
        "solution_explanation": reply.solution_explanation,
    }


def _generate_review_task(
    llm: LLMClient, track: LanguageTrack, ref: TopicRef, learner: AIProfile | None
) -> dict:
    reply = parse_review_task(_complete(llm, review_task_messages(track, ref, learner=learner)))
    return {
        "title": reply.title.strip() or ref.topic.title,
        "description": reply.description,
        "answer_syntax": reply.answer_syntax or None,
        "starter_code": reply.starter,
        "hints": reply.hints,
        "rubric": reply.rubric,
        "reference_answer": reply.reference_answer,
    }


def submit_challenge(
    db: Session,
    llm: LLMClient,
    track: LanguageTrack,
    attempt: ChallengeAttempt,
    code: str,
    tests_passed: int | None,
    tests_total: int | None,
) -> ChallengeAttempt:
    """Complete a challenge: record the browser's test result, or have the AI review the answer."""
    require_in_progress(attempt)
    if challenge_format(attempt) == PracticeFormat.review:
        if tests_passed is not None or tests_total is not None:
            raise ValidationError(
                "This task is reviewed by the AI, not by tests. Reload the page and submit again."
            )
        return _submit_for_review(db, llm, track, attempt, code)
    if tests_passed is None or tests_total is None:
        raise ValidationError("Run the tests first, then submit.")
    return _record_test_result(db, attempt, code, tests_passed, tests_total)


def _record_test_result(
    db: Session, attempt: ChallengeAttempt, code: str, tests_passed: int, tests_total: int
) -> ChallengeAttempt:
    """Tests run in the browser; this records the result.

    The client reports its own result, which is fine for a single-user app. For a
    multi-user deployment, re-run the tests server-side in a sandbox before scoring.
    """
    total = len(attempt.challenge["tests"])
    if tests_total != total or not 0 <= tests_passed <= total:
        raise ValidationError(
            "The test results don't match this challenge. Run the tests again, then submit."
        )
    attempt.code = code
    attempt.tests_passed = tests_passed
    attempt.tests_total = tests_total
    _complete_attempt(attempt, 100 * tests_passed / total)
    db.commit()
    return attempt


def _submit_for_review(
    db: Session, llm: LLMClient, track: LanguageTrack, attempt: ChallengeAttempt, answer: str
) -> ChallengeAttempt:
    """The AI scores every rubric point (0-1); the score is their average. If the review fails, the
    attempt stays in progress and the same answer can be submitted again."""
    answer = answer.strip()
    if not answer:
        raise ValidationError("Write an answer before submitting.")
    if len(answer) > MAX_TASK_ANSWER_CHARS:
        raise ValidationError(
            f"Your answer is too long. Shorten it to {MAX_TASK_ANSWER_CHARS:,} characters or fewer."
        )
    task = attempt.challenge
    ref = track.require_topic(attempt.topic_id)
    messages = task_review_messages(track, ref, task, answer, learner=snapshot_for(db, attempt))
    reply = parse_task_review(
        complete_json(llm, messages, temperature=REVIEW_TEMPERATURE), len(task["rubric"])
    )

    db.refresh(attempt)  # another request may have completed or replaced it while the AI worked
    require_in_progress(attempt)
    review = {
        "points": [
            {"requirement": point, "score": grade.score, "feedback": grade.feedback.strip() or None}
            for point, grade in zip(task["rubric"], reply.grades, strict=True)
        ],
        "summary": reply.summary.strip(),
        "improved_answer": reply.improved_answer.strip() or None,
    }
    attempt.challenge = {**task, REVIEW_FIELD: review}  # a new dict, so the JSON column is saved
    attempt.code = answer
    _complete_attempt(attempt, 100 * sum(g.score for g in reply.grades) / len(reply.grades))
    db.commit()
    return attempt


def _complete_attempt(attempt: ChallengeAttempt, raw_score: float) -> None:
    attempt.score = round_score(raw_score)
    attempt.status = AttemptStatus.completed
    attempt.completed_at = utcnow()


def abandon_challenge(db: Session, attempt: ChallengeAttempt) -> ChallengeAttempt:
    abandon(attempt)
    db.commit()
    return attempt


def list_challenges(db: Session, user_id: int, language_id: str, topic_id: str) -> list[ChallengeAttempt]:
    """A topic's challenge attempts, newest first."""
    return list(
        db.scalars(
            select(ChallengeAttempt)
            .where(
                ChallengeAttempt.user_id == user_id,
                ChallengeAttempt.language_id == language_id,
                ChallengeAttempt.topic_id == topic_id,
            )
            .order_by(ChallengeAttempt.created_at.desc(), ChallengeAttempt.id.desc())
        )
    )
