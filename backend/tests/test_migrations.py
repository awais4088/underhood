"""The migrations build exactly the schema the models describe, so model changes without a migration (or
a migration that doesn't match its models) fail here. Also the path every pre-Alembic database takes at
startup: stamped at the baseline, then upgraded."""

from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy import create_engine, inspect, text

import app.models  # noqa: F401  (registers the tables)
from app.core.db import Base
from app.core.migrations import BASELINE_REVISION, alembic_config, migrate


def schema_drift(engine) -> list:
    with engine.connect() as connection:
        context = MigrationContext.configure(connection, opts={"compare_type": True})
        return compare_metadata(context, Base.metadata)


def head_revision(engine) -> str:
    with engine.connect() as connection:
        return connection.execute(text("SELECT version_num FROM alembic_version")).scalar_one()


def test_migrations_on_an_empty_database_match_the_models(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'empty.db'}")
    migrate(engine)
    assert schema_drift(engine) == []
    assert set(inspect(engine).get_table_names()) == set(Base.metadata.tables) | {"alembic_version"}
    engine.dispose()


def test_a_database_from_before_migrations_is_stamped_then_upgraded(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'old.db'}")
    with engine.connect() as connection:  # the schema the old create_all built, with a user in it
        command.upgrade(alembic_config(connection), BASELINE_REVISION)
        connection.execute(text("DROP TABLE alembic_version"))
        connection.execute(
            text(
                "INSERT INTO users (name, email, password_hash, created_at, terms_version, terms_accepted_at) "
                "VALUES ('Ada', 'ada@example.com', 'x', '2026-01-01', 'v', '2026-01-01')"
            )
        )
        connection.commit()
    assert "is_internal" not in {c["name"] for c in inspect(engine).get_columns("users")}

    migrate(engine)
    migrate(engine)  # already at head: nothing to do

    assert schema_drift(engine) == []
    with engine.connect() as connection:
        assert connection.execute(text("SELECT email, is_internal FROM users")).all() == [
            ("ada@example.com", False)
        ]
    assert head_revision(engine) != BASELINE_REVISION
    engine.dispose()
