"""Database migrations (Alembic), applied at startup.

Every schema change is a migration in `backend/migrations/versions/` (`make migration m="..."` writes
one from the models). At startup:

- a fresh database is migrated from scratch (`upgrade head`);
- a database created before Alembic (tables from the old `create_all`, no `alembic_version` table) is
  first stamped at the baseline revision, which matches that schema exactly, then upgraded;
- a database that is already versioned is upgraded.

On PostgreSQL an advisory lock makes concurrent starts (several workers) take turns.
"""

import logging

from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, inspect, text

from app.core.config import BACKEND_DIR

logger = logging.getLogger(__name__)

BASELINE_REVISION = "0001_baseline"
VERSION_TABLE = "alembic_version"
# Any table the baseline creates: its presence without a version table means a pre-Alembic database.
BASELINE_MARKER_TABLE = "users"
MIGRATION_LOCK_KEY = 7_303_011  # arbitrary, constant: pg_advisory_lock id for migrations


def alembic_config(connection=None) -> Config:
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    if connection is not None:
        config.attributes["connection"] = connection
    return config


def migrate(engine: Engine) -> None:
    """Bring the database to the latest schema (see the module docstring)."""
    with engine.connect() as connection:
        postgres = connection.dialect.name == "postgresql"
        if postgres:
            connection.execute(text("SELECT pg_advisory_lock(:key)"), {"key": MIGRATION_LOCK_KEY})
            connection.commit()
        try:
            config = alembic_config(connection)
            tables = set(inspect(connection).get_table_names())
            if BASELINE_MARKER_TABLE in tables and VERSION_TABLE not in tables:
                logger.info(
                    "Database predates migrations: stamping it at the baseline (%s)", BASELINE_REVISION
                )
                command.stamp(config, BASELINE_REVISION)
                connection.commit()
            command.upgrade(config, "head")
            connection.commit()
        finally:
            if postgres:
                connection.execute(text("SELECT pg_advisory_unlock(:key)"), {"key": MIGRATION_LOCK_KEY})
                connection.commit()
