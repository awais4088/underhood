"""Admin commands, run inside the backend container (the Makefile wraps them):

python -m app.cli internal-user EMAIL          # mark a user as internal (the team: full tracks)
python -m app.cli internal-user EMAIL --off    # back to a regular learner
"""

import argparse
import sys
from collections.abc import Callable, Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import User
from app.schemas.auth import normalize_email


def set_internal(db: Session, email: str, internal: bool) -> str:
    """Returns the message to print. Raises LookupError for an unknown email."""
    user = db.scalar(select(User).where(User.email == normalize_email(email)))
    if user is None:
        raise LookupError(f"No account with the email {normalize_email(email)}.")
    user.is_internal = internal
    db.commit()
    state = "now an internal user (sees every track in full)" if internal else "now a regular learner"
    return f"{user.email} is {state}."


def main(argv: Sequence[str] | None = None, session_factory: Callable[[], Session] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m app.cli", description="Underhood admin commands.")
    commands = parser.add_subparsers(dest="command", required=True)
    internal = commands.add_parser("internal-user", help="Mark a user as internal (or not, with --off).")
    internal.add_argument("email")
    internal.add_argument("--off", action="store_true", help="Make them a regular learner again.")
    args = parser.parse_args(argv)

    if session_factory is None:
        from app.core.db import SessionLocal  # connects to DATABASE_URL

        session_factory = SessionLocal
    with session_factory() as db:
        try:
            print(set_internal(db, args.email, internal=not args.off))
        except LookupError as exc:
            print(exc, file=sys.stderr)
            return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
