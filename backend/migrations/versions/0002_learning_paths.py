"""Internal users, learning paths, chosen tracks and track requests

Revision ID: 0002_learning_paths
Revises: 0001_baseline
Create Date: 2026-12-16 19:06:49.061248
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002_learning_paths"
down_revision: str | None = "0001_baseline"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "learning_paths",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("language_id", sa.String(length=64), nullable=False),
        sa.Column("stages", sa.JSON(), nullable=False),
        sa.Column("rationale", sa.Text(), nullable=False),
        sa.Column("profile", sa.JSON(), nullable=False),
        sa.Column("model", sa.String(length=128), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "language_id"),
    )
    op.create_index(op.f("ix_learning_paths_user_id"), "learning_paths", ["user_id"], unique=False)
    op.create_table(
        "track_requests",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("subject", sa.String(length=80), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_track_requests_user_id"), "track_requests", ["user_id"], unique=False)
    op.create_table(
        "user_tracks",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("language_id", sa.String(length=64), nullable=False),
        sa.Column("added_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "language_id"),
    )
    op.create_index(op.f("ix_user_tracks_user_id"), "user_tracks", ["user_id"], unique=False)
    op.add_column("users", sa.Column("is_internal", sa.Boolean(), server_default=sa.false(), nullable=False))


def downgrade() -> None:
    op.drop_column("users", "is_internal")
    op.drop_index(op.f("ix_user_tracks_user_id"), table_name="user_tracks")
    op.drop_table("user_tracks")
    op.drop_index(op.f("ix_track_requests_user_id"), table_name="track_requests")
    op.drop_table("track_requests")
    op.drop_index(op.f("ix_learning_paths_user_id"), table_name="learning_paths")
    op.drop_table("learning_paths")
