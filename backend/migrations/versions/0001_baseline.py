"""Baseline: exactly the schema `create_all` built before migrations (databases from then are stamped here).

Revision ID: 0001_baseline
Revises:
Create Date: 2026-12-16 19:06:14.631777
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0001_baseline"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "assessment_attempts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("language_id", sa.String(length=64), nullable=False),
        sa.Column("topic_id", sa.String(length=128), nullable=False),
        sa.Column("status", sa.String(length=16), nullable=False),
        sa.Column("questions", sa.JSON(), nullable=False),
        sa.Column("answers", sa.JSON(), nullable=True),
        sa.Column("results", sa.JSON(), nullable=True),
        sa.Column("score", sa.Float(), nullable=True),
        sa.Column("passed", sa.Boolean(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("assessment_attempts", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_assessment_attempts_language_id"), ["language_id"], unique=False)
        batch_op.create_index(batch_op.f("ix_assessment_attempts_topic_id"), ["topic_id"], unique=False)
        batch_op.create_index(batch_op.f("ix_assessment_attempts_user_id"), ["user_id"], unique=False)

    op.create_table(
        "challenge_attempts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("language_id", sa.String(length=64), nullable=False),
        sa.Column("topic_id", sa.String(length=128), nullable=False),
        sa.Column("status", sa.String(length=16), nullable=False),
        sa.Column("challenge", sa.JSON(), nullable=False),
        sa.Column("code", sa.Text(), nullable=True),
        sa.Column("tests_passed", sa.Integer(), nullable=True),
        sa.Column("tests_total", sa.Integer(), nullable=True),
        sa.Column("score", sa.Float(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("challenge_attempts", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_challenge_attempts_language_id"), ["language_id"], unique=False)
        batch_op.create_index(batch_op.f("ix_challenge_attempts_topic_id"), ["topic_id"], unique=False)
        batch_op.create_index(batch_op.f("ix_challenge_attempts_user_id"), ["user_id"], unique=False)

    op.create_table(
        "interview_sessions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("language_id", sa.String(length=64), nullable=False),
        sa.Column("topic_ids", sa.JSON(), nullable=False),
        sa.Column("status", sa.String(length=16), nullable=False),
        sa.Column("max_questions", sa.Integer(), nullable=False),
        sa.Column("evaluation", sa.JSON(), nullable=True),
        sa.Column("score", sa.Float(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("interview_sessions", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_interview_sessions_language_id"), ["language_id"], unique=False)
        batch_op.create_index(batch_op.f("ix_interview_sessions_user_id"), ["user_id"], unique=False)

    op.create_table(
        "learner_snapshots",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("attempt_kind", sa.String(length=16), nullable=False),
        sa.Column("attempt_id", sa.Integer(), nullable=False),
        sa.Column("profile", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("attempt_kind", "attempt_id"),
    )
    with op.batch_alter_table("learner_snapshots", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_learner_snapshots_user_id"), ["user_id"], unique=False)

    op.create_table(
        "lesson_variants",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("language_id", sa.String(length=64), nullable=False),
        sa.Column("topic_id", sa.String(length=128), nullable=False),
        sa.Column("audience", sa.String(length=16), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("model", sa.String(length=128), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("language_id", "topic_id", "audience"),
    )
    op.create_table(
        "lessons",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("language_id", sa.String(length=64), nullable=False),
        sa.Column("topic_id", sa.String(length=128), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("model", sa.String(length=128), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("language_id", "topic_id"),
    )
    op.create_table(
        "topic_progress",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("language_id", sa.String(length=64), nullable=False),
        sa.Column("topic_id", sa.String(length=128), nullable=False),
        sa.Column("learned_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "language_id", "topic_id"),
    )
    with op.batch_alter_table("topic_progress", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_topic_progress_language_id"), ["language_id"], unique=False)
        batch_op.create_index(batch_op.f("ix_topic_progress_user_id"), ["user_id"], unique=False)

    op.create_table(
        "user_lessons",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("language_id", sa.String(length=64), nullable=False),
        sa.Column("topic_id", sa.String(length=128), nullable=False),
        sa.Column("audience", sa.String(length=16), nullable=False),
        sa.Column("first_viewed_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "language_id", "topic_id"),
    )
    with op.batch_alter_table("user_lessons", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_user_lessons_user_id"), ["user_id"], unique=False)

    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=60), nullable=False),
        sa.Column("email", sa.String(length=254), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_path", sa.String(length=300), nullable=True),
        sa.Column("terms_version", sa.String(length=32), nullable=False),
        sa.Column("terms_accepted_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("profile", sa.JSON(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email"),
    )
    op.create_table(
        "auth_sessions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("jti", sa.String(length=64), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("replaced_by", sa.String(length=64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("user_agent", sa.String(length=255), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("jti"),
    )
    with op.batch_alter_table("auth_sessions", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_auth_sessions_user_id"), ["user_id"], unique=False)

    op.create_table(
        "interview_turns",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("session_id", sa.Integer(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("role", sa.String(length=16), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["session_id"], ["interview_sessions.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("session_id", "position"),
    )


def downgrade() -> None:
    op.drop_table("interview_turns")
    with op.batch_alter_table("auth_sessions", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_auth_sessions_user_id"))

    op.drop_table("auth_sessions")
    op.drop_table("users")
    with op.batch_alter_table("user_lessons", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_user_lessons_user_id"))

    op.drop_table("user_lessons")
    with op.batch_alter_table("topic_progress", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_topic_progress_user_id"))
        batch_op.drop_index(batch_op.f("ix_topic_progress_language_id"))

    op.drop_table("topic_progress")
    op.drop_table("lessons")
    op.drop_table("lesson_variants")
    with op.batch_alter_table("learner_snapshots", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_learner_snapshots_user_id"))

    op.drop_table("learner_snapshots")
    with op.batch_alter_table("interview_sessions", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_interview_sessions_user_id"))
        batch_op.drop_index(batch_op.f("ix_interview_sessions_language_id"))

    op.drop_table("interview_sessions")
    with op.batch_alter_table("challenge_attempts", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_challenge_attempts_user_id"))
        batch_op.drop_index(batch_op.f("ix_challenge_attempts_topic_id"))
        batch_op.drop_index(batch_op.f("ix_challenge_attempts_language_id"))

    op.drop_table("challenge_attempts")
    with op.batch_alter_table("assessment_attempts", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_assessment_attempts_user_id"))
        batch_op.drop_index(batch_op.f("ix_assessment_attempts_topic_id"))
        batch_op.drop_index(batch_op.f("ix_assessment_attempts_language_id"))

    op.drop_table("assessment_attempts")
