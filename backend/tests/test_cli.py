"""python -m app.cli internal-user EMAIL [--off] (make internal-user)."""

from app.cli import main
from app.models import User


def is_internal(session_factory, user_id: int = 1) -> bool:
    with session_factory() as db:
        return db.get(User, user_id).is_internal


def test_internal_user_on_and_off(client, session_factory, capsys):
    assert client.get("/api/auth/me").json()["is_internal"] is False

    assert main(["internal-user", "  ADA@example.com "], session_factory=session_factory) == 0
    assert "ada@example.com is now an internal user" in capsys.readouterr().out
    assert is_internal(session_factory)
    assert client.get("/api/auth/me").json()["is_internal"] is True

    assert main(["internal-user", "ada@example.com", "--off"], session_factory=session_factory) == 0
    assert not is_internal(session_factory)


def test_unknown_email_fails(client, session_factory, capsys):
    assert main(["internal-user", "nobody@example.com"], session_factory=session_factory) == 1
    assert "No account" in capsys.readouterr().err
