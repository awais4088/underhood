"""Lifecycle rules shared by assessment and challenge attempts."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.db import utcnow
from app.core.errors import ConflictError
from app.models import AssessmentAttempt, AttemptStatus, ChallengeAttempt

type TopicAttempt = AssessmentAttempt | ChallengeAttempt


def require_in_progress(attempt: TopicAttempt) -> None:
    if attempt.status != AttemptStatus.in_progress:
        raise ConflictError(f"This {attempt.display_name} has already ended. Start a new one to keep going.")


def abandon(attempt: TopicAttempt) -> None:
    """Mark an unfinished attempt abandoned. Abandoned attempts never count toward scores."""
    require_in_progress(attempt)
    attempt.status = AttemptStatus.abandoned
    attempt.completed_at = utcnow()


def abandon_open_attempts(db: Session, new_attempt: TopicAttempt) -> None:
    """Abandon the user's unfinished attempts of the same kind for the same topic, so only
    the newest attempt can be submitted. Call before adding `new_attempt`."""
    model = type(new_attempt)
    open_attempts = db.scalars(
        select(model).where(
            model.user_id == new_attempt.user_id,
            model.language_id == new_attempt.language_id,
            model.topic_id == new_attempt.topic_id,
            model.status == AttemptStatus.in_progress,
        )
    )
    for attempt in open_attempts:
        abandon(attempt)
