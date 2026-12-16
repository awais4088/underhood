"""What a learner has already started: topics they marked as read or have any attempt on (quiz, practice
or interview, in any state). Used to keep learning paths and track lists from taking away anything a
learner has worked on."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AssessmentAttempt, ChallengeAttempt, InterviewSession, TopicProgress


def started_topic_ids(db: Session, user_id: int, language_id: str) -> set[str]:
    """Topics of one track with progress or attempts."""
    started: set[str] = set()
    for model in (TopicProgress, AssessmentAttempt, ChallengeAttempt):
        started.update(
            db.scalars(
                select(model.topic_id).where(model.user_id == user_id, model.language_id == language_id)
            )
        )
    for topic_ids in db.scalars(
        select(InterviewSession.topic_ids).where(
            InterviewSession.user_id == user_id, InterviewSession.language_id == language_id
        )
    ):
        started.update(topic_ids or [])
    return started


def started_language_ids(db: Session, user_id: int) -> set[str]:
    """Tracks with any progress or attempts."""
    started: set[str] = set()
    for model in (TopicProgress, AssessmentAttempt, ChallengeAttempt, InterviewSession):
        started.update(db.scalars(select(model.language_id).where(model.user_id == user_id).distinct()))
    return started
