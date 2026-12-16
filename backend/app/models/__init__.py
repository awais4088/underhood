"""Database tables.

Every row is keyed by (user_id, language_id, topic_id) where relevant. Language and
topic ids are the string ids from the content files, so a new language needs no
schema change.

Every schema change is an Alembic migration (backend/migrations/versions/, applied at startup; see
app/core/migrations.py). Change a model, then run `make migration m="what changed"` and review the file.
"""

from datetime import datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import JSON, Float, ForeignKey, Integer, String, Text, UniqueConstraint, false
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base, UTCDateTime, utcnow


class AttemptStatus(StrEnum):
    in_progress = "in_progress"
    completed = "completed"
    abandoned = "abandoned"


class User(Base):
    """An account. Rows of user-owned tables point at `id` (data created before accounts existed
    belongs to user 1, the first account)."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(60))
    email: Mapped[str] = mapped_column(String(254), unique=True)  # trimmed and lower-cased
    password_hash: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)
    last_path: Mapped[str | None] = mapped_column(String(300), nullable=True)
    terms_version: Mapped[str] = mapped_column(String(32))  # version of the Terms the user accepted
    terms_accepted_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)
    # The onboarding answers (app.core.learner.LearnerProfile as JSON); null until onboarding is done.
    profile: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    # The team: always sees every track in full (no personal learning paths). `make internal-user`.
    is_internal: Mapped[bool] = mapped_column(default=False, server_default=false())


class AuthSession(Base):
    """One signed-in device: the refresh token with this `jti`. Rotated on every refresh."""

    __tablename__ = "auth_sessions"

    id: Mapped[int] = mapped_column(primary_key=True)
    jti: Mapped[str] = mapped_column(String(64), unique=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime())
    revoked_at: Mapped[datetime | None] = mapped_column(UTCDateTime(), nullable=True)
    # The session that replaced this one at a refresh (for the concurrent-refresh grace period).
    replaced_by: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)
    user_agent: Mapped[str | None] = mapped_column(String(255), nullable=True)


class UserOwned(Base):
    """Base for tables whose rows belong to one user."""

    __abstract__ = True
    display_name = "record"  # the UI word, used in learner-facing messages

    user_id: Mapped[int] = mapped_column(Integer, index=True)


class TopicProgress(UserOwned):
    """A topic the user marked as learned (lesson read)."""

    __tablename__ = "topic_progress"
    __table_args__ = (UniqueConstraint("user_id", "language_id", "topic_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    language_id: Mapped[str] = mapped_column(String(64), index=True)
    topic_id: Mapped[str] = mapped_column(String(128))
    learned_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)


class Lesson(Base):
    """Cached AI-generated lesson. Shared by all users."""

    __tablename__ = "lessons"
    __table_args__ = (UniqueConstraint("language_id", "topic_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    language_id: Mapped[str] = mapped_column(String(64))
    topic_id: Mapped[str] = mapped_column(String(128))
    content: Mapped[str] = mapped_column(Text)
    model: Mapped[str] = mapped_column(String(128))
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)


class LessonVariant(Base):
    """Cached AI-generated lesson for one audience band (app.core.learner.AudienceBand). Shared by every
    user in that band. Rows of the older `lessons` table serve as the intermediate variant until an
    intermediate variant is written."""

    __tablename__ = "lesson_variants"
    __table_args__ = (UniqueConstraint("language_id", "topic_id", "audience"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    language_id: Mapped[str] = mapped_column(String(64))
    topic_id: Mapped[str] = mapped_column(String(128))
    audience: Mapped[str] = mapped_column(String(16))
    content: Mapped[str] = mapped_column(Text)
    model: Mapped[str] = mapped_column(String(128))
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)


class UserLesson(UserOwned):
    """The lesson variant a user first saw for a topic. They keep it even if their profile changes."""

    __tablename__ = "user_lessons"
    __table_args__ = (UniqueConstraint("user_id", "language_id", "topic_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    language_id: Mapped[str] = mapped_column(String(64))
    topic_id: Mapped[str] = mapped_column(String(128))
    audience: Mapped[str] = mapped_column(String(16))
    first_viewed_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)


class LearnerSnapshot(UserOwned):
    """The learner profile (AI fields only) as it was when an attempt started. Everything the AI does
    later in that attempt (grading, follow-up questions, the evaluation) uses it, so editing the
    profile never changes an attempt already started. No row: the attempt started without a profile.

    A separate table because create_all can't add a column to the existing attempt tables, and the
    assessment and interview rows have no JSON object column that is set from the start."""

    __tablename__ = "learner_snapshots"
    __table_args__ = (UniqueConstraint("attempt_kind", "attempt_id"),)
    display_name = "profile snapshot"

    id: Mapped[int] = mapped_column(primary_key=True)
    attempt_kind: Mapped[str] = mapped_column(String(16))  # the attempt's __tablename__
    attempt_id: Mapped[int] = mapped_column(Integer)
    profile: Mapped[dict[str, Any]] = mapped_column(JSON)  # app.core.learner.AIProfile
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)


class AssessmentAttempt(UserOwned):
    __tablename__ = "assessment_attempts"
    display_name = "quiz"

    id: Mapped[int] = mapped_column(primary_key=True)
    language_id: Mapped[str] = mapped_column(String(64), index=True)
    topic_id: Mapped[str] = mapped_column(String(128), index=True)
    status: Mapped[AttemptStatus] = mapped_column(String(16), default=AttemptStatus.in_progress)
    questions: Mapped[list[dict[str, Any]]] = mapped_column(JSON)  # includes answer keys
    answers: Mapped[list[Any] | None] = mapped_column(JSON, nullable=True)
    results: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON, nullable=True)
    score: Mapped[float | None] = mapped_column(Float, nullable=True)  # 0-100
    passed: Mapped[bool | None] = mapped_column(nullable=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)
    completed_at: Mapped[datetime | None] = mapped_column(UTCDateTime(), nullable=True)


class ChallengeAttempt(UserOwned):
    """A coding challenge. Tests run in the browser; the result is reported back."""

    __tablename__ = "challenge_attempts"
    display_name = "challenge"

    id: Mapped[int] = mapped_column(primary_key=True)
    language_id: Mapped[str] = mapped_column(String(64), index=True)
    topic_id: Mapped[str] = mapped_column(String(128), index=True)
    status: Mapped[AttemptStatus] = mapped_column(String(16), default=AttemptStatus.in_progress)
    challenge: Mapped[dict[str, Any]] = mapped_column(JSON)
    code: Mapped[str | None] = mapped_column(Text, nullable=True)
    tests_passed: Mapped[int | None] = mapped_column(Integer, nullable=True)
    tests_total: Mapped[int | None] = mapped_column(Integer, nullable=True)
    score: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)
    completed_at: Mapped[datetime | None] = mapped_column(UTCDateTime(), nullable=True)


class InterviewSession(UserOwned):
    __tablename__ = "interview_sessions"
    display_name = "interview"

    id: Mapped[int] = mapped_column(primary_key=True)
    language_id: Mapped[str] = mapped_column(String(64), index=True)
    topic_ids: Mapped[list[str]] = mapped_column(JSON)  # one concept, or several for practice
    status: Mapped[AttemptStatus] = mapped_column(String(16), default=AttemptStatus.in_progress)
    max_questions: Mapped[int] = mapped_column(Integer)
    evaluation: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    score: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)
    completed_at: Mapped[datetime | None] = mapped_column(UTCDateTime(), nullable=True)

    turns: Mapped[list["InterviewTurn"]] = relationship(
        back_populates="session", order_by="InterviewTurn.position", cascade="all, delete-orphan"
    )

    @property
    def questions_asked(self) -> int:
        return sum(1 for t in self.turns if t.role == "interviewer")


class InterviewTurn(Base):
    __tablename__ = "interview_turns"
    # Two concurrent answers to the same question would both claim the next position.
    __table_args__ = (UniqueConstraint("session_id", "position"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    session_id: Mapped[int] = mapped_column(ForeignKey("interview_sessions.id", ondelete="CASCADE"))
    position: Mapped[int] = mapped_column(Integer)
    role: Mapped[str] = mapped_column(String(16))  # "interviewer" | "candidate"
    content: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)

    session: Mapped[InterviewSession] = relationship(back_populates="turns")


class LearningPath(UserOwned):
    """A learner's personal path through one track: the topics picked for them, in stages
    (docs/LEARNING_PATHS.md). `stages` is [{"title", "summary", "topic_ids"}], in curriculum order."""

    __tablename__ = "learning_paths"
    __table_args__ = (UniqueConstraint("user_id", "language_id"),)
    display_name = "learning path"

    id: Mapped[int] = mapped_column(primary_key=True)
    language_id: Mapped[str] = mapped_column(String(64))
    stages: Mapped[list[dict[str, Any]]] = mapped_column(JSON)
    rationale: Mapped[str] = mapped_column(Text)
    profile: Mapped[dict[str, Any]] = mapped_column(JSON)  # the profile the path was built for
    model: Mapped[str] = mapped_column(String(128))  # the AI model, or "fallback" (deterministic pick)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)


class UserTrack(UserOwned):
    """A track the learner added (chose in onboarding or added later)."""

    __tablename__ = "user_tracks"
    __table_args__ = (UniqueConstraint("user_id", "language_id"),)
    display_name = "track"

    id: Mapped[int] = mapped_column(primary_key=True)
    language_id: Mapped[str] = mapped_column(String(64))
    added_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)


class TrackRequest(UserOwned):
    """A subject the learner asked for that we don't offer yet (demand for new tracks). Never sent to the
    AI and never shown to other users."""

    __tablename__ = "track_requests"
    display_name = "track request"

    id: Mapped[int] = mapped_column(primary_key=True)
    subject: Mapped[str] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=utcnow)
