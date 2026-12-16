from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.client import LLMClient, complete_json
from app.ai.payloads import parse_challenge
from app.ai.prompts import challenge_messages
from app.content.registry import LanguageTrack, TopicRef
from app.core.config import Settings
from app.core.db import utcnow
from app.core.errors import ValidationError
from app.models import AttemptStatus, ChallengeAttempt
from app.services.attempts import abandon, abandon_open_attempts, require_in_progress
from app.services.progress import build_track_state, require_unlocked
from app.services.scoring import round_score

CHALLENGE_TEMPERATURE = 0.6  # a little variety between generated challenges


def start_challenge(
    db: Session, llm: LLMClient, user_id: int, track: LanguageTrack, topic_id: str, settings: Settings
) -> ChallengeAttempt:
    """Generate a new challenge. Any unfinished challenge for the topic is abandoned."""
    concept = require_unlocked(build_track_state(db, user_id, track, settings), topic_id)
    attempt = ChallengeAttempt(
        user_id=user_id,
        language_id=track.id,
        topic_id=topic_id,
        challenge=_generate_challenge(llm, track, concept.ref),
    )
    abandon_open_attempts(db, attempt)
    db.add(attempt)
    db.commit()
    return attempt


def _generate_challenge(llm: LLMClient, track: LanguageTrack, ref: TopicRef) -> dict:
    reply = parse_challenge(
        complete_json(llm, challenge_messages(track, ref), temperature=CHALLENGE_TEMPERATURE)
    )
    return {
        "title": reply.title.strip() or ref.topic.title,
        "description": reply.description,
        "function_name": reply.function_name.strip(),
        "starter_code": reply.starter_code,
        "tests": [t.model_dump() for t in reply.tests],
        "hints": reply.hints,
        "solution_explanation": reply.solution_explanation,
    }


def submit_challenge(
    db: Session, attempt: ChallengeAttempt, code: str, tests_passed: int, tests_total: int
) -> ChallengeAttempt:
    """Tests run in the browser; this records the result.

    The client reports its own result, which is fine for a single-user app. For a
    multi-user deployment, re-run the tests server-side in a sandbox before scoring.
    """
    require_in_progress(attempt)
    total = len(attempt.challenge["tests"])
    if tests_total != total or not 0 <= tests_passed <= total:
        raise ValidationError(f"Expected results for {total} tests.")
    attempt.code = code
    attempt.tests_passed = tests_passed
    attempt.tests_total = tests_total
    attempt.score = round_score(100 * tests_passed / total)
    attempt.status = AttemptStatus.completed
    attempt.completed_at = utcnow()
    db.commit()
    return attempt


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
