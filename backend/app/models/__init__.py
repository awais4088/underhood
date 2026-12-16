"""Database tables.

Every row is keyed by (user_id, language_id, topic_id) where relevant. Language and
topic ids are the string ids from the content files, so a new language needs no
schema change.
"""

from datetime import datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import JSON, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base, UTCDateTime, utcnow


class AttemptStatus(StrEnum):
    in_progress = "in_progress"
    completed = "completed"
    abandoned = "abandoned"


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
