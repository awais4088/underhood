"""Learner profile snapshots: an attempt keeps the profile it started with.

Everything the AI does later in an attempt (grading a quiz, reviewing a task, the interviewer's follow-ups
and the final evaluation) uses the snapshot, so editing the profile only affects what starts afterwards.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.learner import AIProfile
from app.models import AssessmentAttempt, ChallengeAttempt, InterviewSession, LearnerSnapshot

type Attempt = AssessmentAttempt | ChallengeAttempt | InterviewSession


def save_snapshot(db: Session, attempt: Attempt, learner: AIProfile | None) -> None:
    """Store the profile with a new attempt (flushed here to get its id; the caller commits).
    Nothing is stored without a profile."""
    if learner is None:
        return
    db.flush()
    db.add(
        LearnerSnapshot(
            user_id=attempt.user_id,
            attempt_kind=attempt.__tablename__,
            attempt_id=attempt.id,
            profile=learner.model_dump(mode="json"),
        )
    )


def snapshot_for(db: Session, attempt: Attempt) -> AIProfile | None:
    """The profile the attempt started with; None for attempts started without one."""
    row = db.scalar(
        select(LearnerSnapshot).where(
            LearnerSnapshot.attempt_kind == attempt.__tablename__, LearnerSnapshot.attempt_id == attempt.id
        )
    )
    return AIProfile.model_validate(row.profile) if row else None
