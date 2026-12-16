"""Accounts and sign-in (docs/AUTH.md): sign-up, sign-in, refresh rotation and reuse detection, sign-out,
the current user, last path, rate limits, terms, deleting an account, and that every API route outside
the public allowlist needs an access token."""

import re
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app.api.routes.auth import REFRESH_COOKIE
from app.core.config import TERMS_VERSION, get_settings
from app.core.db import Base, utcnow
from app.core.rate_limit import SlidingWindowLimiter
from app.core.security import create_access_token
from app.models import AuthSession, User
from app.services import auth as auth_svc
from tests.conftest import TEST_PASSWORD, answer_all_questions, pass_assessment, sign_up, start_interview

PUBLIC_ROUTES = {
    ("GET", "/api/health"),
    ("GET", "/api/catalog"),
    ("POST", "/api/auth/signup"),
    ("POST", "/api/auth/login"),
    ("POST", "/api/auth/refresh"),
    ("POST", "/api/auth/logout"),
}
SIGNUP = {"name": "Grace", "email": "grace@example.com", "password": TEST_PASSWORD, "accept_terms": True}


def login(client: TestClient, email: str, password: str = TEST_PASSWORD):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def refresh_cookie(res) -> str:
    """The Set-Cookie header of a response that sets the refresh cookie."""
    [header] = [h for h in res.headers.get_list("set-cookie") if h.startswith(f"{REFRESH_COOKIE}=")]
    return header


# ---------------------------------------------------------------- sign-up


def test_signup_returns_a_session_and_sets_the_refresh_cookie(anon_client):
    res = anon_client.post("/api/auth/signup", json={**SIGNUP, "email": "  Grace@Example.COM "})
    assert res.status_code == 201
    body = res.json()
    assert body["token_type"] == "bearer" and body["expires_in"] == 15 * 60
    user = body["user"]
    assert user["email"] == "grace@example.com"  # trimmed and lower-cased
    assert user["name"] == "Grace" and user["last_path"] is None
    assert user["terms_version"] == TERMS_VERSION
    assert user["onboarded"] is False and user["profile"] is None
    assert "password" not in str(body) and "hash" not in str(body)

    cookie = refresh_cookie(res).lower()
    assert "httponly" in cookie and "samesite=strict" in cookie and "path=/api/auth" in cookie
    assert "secure" not in cookie  # COOKIE_SECURE=false in tests (plain http)

    me = anon_client.get("/api/auth/me", headers={"Authorization": f"Bearer {body['access_token']}"})
    assert me.json() == user


def test_first_account_gets_id_1_and_so_the_existing_local_data(anon_client):
    assert sign_up(anon_client, "first@example.com")["user"]["id"] == 1


def test_signup_stores_an_argon2_hash_and_when_terms_were_accepted(anon_client, session_factory):
    sign_up(anon_client, "grace@example.com")
    with session_factory() as db:
        user = db.scalar(select(User))
    assert user.password_hash.startswith("$argon2id$") and TEST_PASSWORD not in user.password_hash
    assert user.terms_version == TERMS_VERSION and user.terms_accepted_at is not None


def test_cookie_is_secure_when_cookie_secure_is_on(anon_client, monkeypatch):
    monkeypatch.setenv("COOKIE_SECURE", "true")
    get_settings.cache_clear()
    res = anon_client.post("/api/auth/signup", json=SIGNUP)
    assert "secure" in refresh_cookie(res).lower()


def test_duplicate_email_is_a_409(anon_client):
    sign_up(anon_client, "grace@example.com")
    res = anon_client.post("/api/auth/signup", json={**SIGNUP, "email": "GRACE@example.com"})
    assert res.status_code == 409
    assert res.json()["code"] == "email_taken"
    assert "Sign in instead" in res.json()["detail"]


@pytest.mark.parametrize(
    ("changes", "message"),
    [
        ({"password": "short"}, "at least 8 characters"),
        ({"password": "x" * 129}, "128 characters or fewer"),
        ({"email": "not-an-email"}, "That email doesn't look right"),
        ({"name": "   "}, "Enter your name"),
        ({"name": "n" * 61}, "60 characters or fewer"),
        ({"accept_terms": False}, "Please accept the Terms and Privacy Policy to create an account."),
    ],
)
def test_signup_validation_is_friendly(anon_client, changes, message):
    res = anon_client.post("/api/auth/signup", json={**SIGNUP, **changes})
    assert res.status_code == 422
    assert res.json()["code"] == "invalid_request"
    assert message in res.json()["detail"]
    assert TEST_PASSWORD not in res.text


def test_signup_without_accepting_the_terms_is_refused(anon_client):
    body = {k: v for k, v in SIGNUP.items() if k != "accept_terms"}
    res = anon_client.post("/api/auth/signup", json=body)
    assert res.status_code == 422
    assert res.json()["detail"] == "Please accept the Terms and Privacy Policy to create an account."


# ---------------------------------------------------------------- sign-in


def test_login_works_with_any_email_case(anon_client):
    sign_up(anon_client, "grace@example.com")
    res = login(anon_client, " GRACE@example.com")
    assert res.status_code == 200
    assert res.json()["user"]["email"] == "grace@example.com"
    assert refresh_cookie(res)


def test_unknown_email_and_wrong_password_get_the_same_error(anon_client):
    sign_up(anon_client, "grace@example.com")
    wrong_password = login(anon_client, "grace@example.com", "not the password")
    unknown_email = login(anon_client, "nobody@example.com")
    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json()
    assert wrong_password.json()["code"] == "invalid_credentials"


def test_login_for_an_unknown_email_still_checks_a_password(anon_client, monkeypatch):
    """So response time doesn't reveal which emails have an account."""
    checks = []
    monkeypatch.setattr(auth_svc, "burn_password_check", lambda password: checks.append(password))
    login(anon_client, "nobody@example.com", "guess")
    assert checks == ["guess"]


# ---------------------------------------------------------------- tokens


def test_requests_without_a_token_need_sign_in(anon_client):
    res = anon_client.get("/api/languages")
    assert res.status_code == 401
    assert res.json() == {"detail": "Please sign in to continue.", "code": "auth_required"}
    assert res.headers["www-authenticate"] == "Bearer"


@pytest.mark.parametrize("header", ["Bearer not-a-jwt", "Basic abc", "Bearer "])
def test_malformed_tokens_need_sign_in(anon_client, header):
    res = anon_client.get("/api/languages", headers={"Authorization": header})
    assert res.status_code == 401
    assert res.json()["code"] == "auth_required"


def test_expired_access_token_is_token_expired(client):
    settings = get_settings()
    old = create_access_token(
        1, settings, now=utcnow() - timedelta(minutes=settings.access_token_minutes + 1)
    )
    res = client.get("/api/languages", headers={"Authorization": f"Bearer {old}"})
    assert res.status_code == 401
    assert res.json() == {"detail": "Your session expired. Sign in again.", "code": "token_expired"}


def test_a_refresh_token_is_not_an_access_token(anon_client):
    res = anon_client.post("/api/auth/signup", json=SIGNUP)
    token = re.match(rf"{REFRESH_COOKIE}=([^;]+)", refresh_cookie(res)).group(1)
    res = anon_client.get("/api/languages", headers={"Authorization": f"Bearer {token}"})
    assert res.json()["code"] == "auth_required"


def test_a_token_signed_with_another_secret_is_rejected(client, monkeypatch):
    monkeypatch.setenv("JWT_SECRET", "another-secret-that-is-long-enough-too")
    get_settings.cache_clear()
    assert client.get("/api/languages").json()["code"] == "auth_required"


# ---------------------------------------------------------------- refresh, rotation, sign-out


def test_refresh_rotates_the_session(anon_client, session_factory):
    sign_up(anon_client, "grace@example.com")
    first_cookie = anon_client.cookies.get(REFRESH_COOKIE)

    res = anon_client.post("/api/auth/refresh")
    assert res.status_code == 200
    assert res.json()["user"]["email"] == "grace@example.com"
    assert anon_client.cookies.get(REFRESH_COOKIE) != first_cookie
    me = anon_client.get("/api/auth/me", headers={"Authorization": f"Bearer {res.json()['access_token']}"})
    assert me.status_code == 200
    with session_factory() as db:
        sessions = db.scalars(select(AuthSession).order_by(AuthSession.id)).all()
    assert [s.revoked_at is not None for s in sessions] == [True, False]


def test_refresh_without_a_cookie_is_session_expired(anon_client):
    res = anon_client.post("/api/auth/refresh")
    assert res.status_code == 401
    assert res.json()["code"] == "session_expired"


def test_reusing_a_rotated_refresh_token_revokes_every_session(anon_client, session_factory, monkeypatch):
    sign_up(anon_client, "grace@example.com")
    stolen = anon_client.cookies.get(REFRESH_COOKIE)
    anon_client.post("/api/auth/refresh")  # the real user rotates

    monkeypatch.setattr(auth_svc, "REUSE_GRACE_SECONDS", 0)  # well after the rotation
    thief = TestClient(anon_client.app, cookies={REFRESH_COOKIE: stolen})
    res = thief.post("/api/auth/refresh")
    assert res.status_code == 401 and res.json()["code"] == "session_expired"

    # The real user's current session was revoked too: they must sign in again.
    res = anon_client.post("/api/auth/refresh")
    assert res.status_code == 401 and res.json()["code"] == "session_expired"
    with session_factory() as db:
        assert all(s.revoked_at is not None for s in db.scalars(select(AuthSession)))


def test_concurrent_refreshes_with_the_same_cookie_both_work(anon_client):
    """Two tabs (or a page that mounts twice) refreshing at the same moment don't sign the user out."""
    sign_up(anon_client, "grace@example.com")
    cookie = anon_client.cookies.get(REFRESH_COOKIE)
    other_tab = TestClient(anon_client.app, cookies={REFRESH_COOKIE: cookie})
    assert anon_client.post("/api/auth/refresh").status_code == 200
    assert other_tab.post("/api/auth/refresh").status_code == 200
    assert anon_client.post("/api/auth/refresh").status_code == 200


def test_logout_revokes_the_session_and_clears_the_cookie(anon_client):
    sign_up(anon_client, "grace@example.com")
    cookie = anon_client.cookies.get(REFRESH_COOKIE)
    res = anon_client.post("/api/auth/logout")
    assert res.status_code == 204
    assert 'underhood_refresh=""' in refresh_cookie(res) and "max-age=0" in refresh_cookie(res).lower()

    replay = TestClient(anon_client.app, cookies={REFRESH_COOKIE: cookie})
    assert replay.post("/api/auth/refresh").json()["code"] == "session_expired"


def test_logout_never_fails(anon_client):
    assert anon_client.post("/api/auth/logout").status_code == 204
    anon_client.cookies.set(REFRESH_COOKIE, "garbage", path="/api/auth")
    assert anon_client.post("/api/auth/logout").status_code == 204


def test_expired_sessions_are_pruned_at_sign_in(anon_client, session_factory):
    sign_up(anon_client, "grace@example.com")
    with session_factory() as db:
        db.execute(AuthSession.__table__.update().values(expires_at=utcnow() - timedelta(days=1)))
        db.commit()
    login(anon_client, "grace@example.com")
    with session_factory() as db:
        assert db.scalar(select(func.count()).select_from(AuthSession)) == 1


# ---------------------------------------------------------------- me and last path


def test_me_needs_a_token(anon_client):
    assert anon_client.get("/api/auth/me").json()["code"] == "auth_required"


def test_last_path_is_saved_and_returned(client):
    res = client.put("/api/auth/me/last-path", json={"path": "/alpha/topics/first?tab=quiz"})
    assert res.status_code == 204
    assert client.get("/api/auth/me").json()["last_path"] == "/alpha/topics/first?tab=quiz"


@pytest.mark.parametrize(
    "path",
    [
        "/",
        "/login",
        "/login?next=/alpha",
        "/signup",
        "/signup/",
        "alpha/topics",
        "https://evil.example.com/",
        "//evil.example.com/x",
        "/\\evil.example.com",
        "/alpha\n/x",
        "/" + "a" * 300,
    ],
)
def test_last_path_must_be_an_app_page(client, path):
    res = client.put("/api/auth/me/last-path", json={"path": path})
    assert res.status_code == 422
    assert res.json()["code"] == "invalid_request"


def test_a_deleted_users_token_needs_sign_in(client, session_factory):
    with session_factory() as db:
        db.delete(db.get(User, 1))
        db.commit()
    assert client.get("/api/auth/me").json()["code"] == "auth_required"


# ---------------------------------------------------------------- rate limits


def test_sign_in_attempts_are_rate_limited(anon_client):
    sign_up(anon_client, "grace@example.com")  # attempt 1
    for _ in range(get_settings().auth_rate_limit_attempts - 1):
        assert login(anon_client, "grace@example.com", "wrong password").status_code == 401
    res = login(anon_client, "grace@example.com")  # right password, but too many attempts
    assert res.status_code == 429
    assert res.json() == {
        "detail": "Too many attempts. Wait a few minutes, then try again.",
        "code": "too_many_attempts",
    }
    assert int(res.headers["retry-after"]) > 0

    anon_client.app.state.auth_limiter.clear()
    assert login(anon_client, "grace@example.com").status_code == 200


def test_limiter_counts_per_key_and_slides():
    now = [0.0]
    limiter = SlidingWindowLimiter(attempts=2, window_seconds=60, clock=lambda: now[0])
    assert limiter.hit("ip:a", "email:x") == 0
    assert limiter.hit("ip:a", "email:y") == 0
    assert limiter.hit("ip:a", "email:z") > 0  # the IP is at its limit
    assert limiter.hit("ip:b", "email:x") == 0  # another IP, and email x has one attempt left
    assert limiter.hit("ip:c", "email:x") > 0  # now email x is at its limit
    now[0] = 61
    assert limiter.hit("ip:a", "email:x") == 0  # the window slid past the old attempts


# ---------------------------------------------------------------- public routes and protection


def test_catalog_is_public_and_counts_topics(anon_client):
    res = anon_client.get("/api/catalog")
    assert res.status_code == 200
    by_id = {t["id"]: t for t in res.json()}
    assert set(by_id) == {"alpha", "beta", "gamma", "delta"}
    assert by_id["alpha"] == {
        "id": "alpha",
        "kind": "language",
        "name": "Alpha",
        "track_name": "Alpha Engineering",
        "tagline": "Test track.",
        "color": "#123456",
        "module_count": 2,
        "topic_count": 3,
        "hands_on_count": 2,
    }
    assert by_id["gamma"]["kind"] == "skill" and by_id["gamma"]["hands_on_count"] == 3


def test_health_is_public(anon_client):
    assert anon_client.get("/api/health").status_code == 200


def api_routes(app) -> list[tuple[str, str]]:
    """Every (method, path) of the API, from the OpenAPI schema (which lists every mounted route)."""
    return [
        (method.upper(), path)
        for path, operations in app.openapi()["paths"].items()
        if path.startswith("/api")
        for method in operations
    ]


def test_every_public_route_exists(anon_client):
    assert set(api_routes(anon_client.app)) >= PUBLIC_ROUTES


def test_every_other_api_route_needs_a_token(anon_client):
    protected = [r for r in api_routes(anon_client.app) if r not in PUBLIC_ROUTES]
    assert len(protected) > 20
    for method, path in protected:
        url = re.sub(r"\{[^}]+\}", "1", path)
        res = anon_client.request(method, url, json={})
        assert res.status_code == 401, f"{method} {path} answered {res.status_code} without a token"
        assert res.json()["code"] == "auth_required"


# ---------------------------------------------------------------- users are separate


def test_users_cannot_see_each_others_attempts(client, new_client, fake_llm):
    attempt = client.post("/api/languages/alpha/topics/first/assessments").json()
    pass_assessment(client, "alpha", "first")
    interview = start_interview(client, "alpha", ["first"])
    challenge = client.post("/api/languages/alpha/topics/first/challenges").json()

    other = new_client("grace@example.com", "Grace")
    assert other.get(f"/api/assessments/{attempt['id']}").status_code == 404
    assert other.post(f"/api/assessments/{attempt['id']}/abandon").status_code == 404
    assert other.get(f"/api/interviews/{interview['id']}").status_code == 404
    assert other.get(f"/api/challenges/{challenge['id']}").status_code == 404
    assert other.get("/api/languages/alpha/topics/first/assessments").json() == []
    assert other.get("/api/languages/alpha/interviews").json() == []
    # ...and their own progress is their own.
    assert client.get("/api/languages/alpha").json()["completed_topics"] == 1
    assert other.get("/api/languages/alpha").json()["completed_topics"] == 0


# ---------------------------------------------------------------- deleting an account


def rows_of_user(db, user_id: int) -> dict[str, int]:
    """Rows in every table that has a user_id column (plus the user itself)."""
    counts = {}
    for table in Base.metadata.sorted_tables:
        if "user_id" in table.columns:
            counts[table.name] = db.scalar(
                select(func.count()).select_from(table).where(table.c.user_id == user_id)
            )
    counts["users"] = db.scalar(select(func.count()).select_from(User).where(User.id == user_id))
    return counts


def fill_with_data(client):
    client.put(
        "/api/auth/me/profile",
        json={
            **PROFILE,
            "notes": "I like analogies.",
            "tracks": ["alpha"],
            "requested_unavailable": ["Java"],
        },
    )
    assert client.post("/api/languages/alpha/path").status_code == 200
    client.get("/api/languages/alpha/topics/first/lesson")
    client.put("/api/languages/alpha/topics/first/learned")
    pass_assessment(client, "alpha", "first")
    answer_all_questions(client, start_interview(client, "alpha", ["first"]))
    client.post("/api/languages/alpha/topics/first/challenges")
    client.post("/api/auth/refresh")


PROFILE = {"goal": "interview_prep", "experience": "junior", "focus": "backend", "heard_from": "search"}


def test_deleting_the_account_removes_all_of_its_data(client, new_client, session_factory):
    other = new_client("grace@example.com", "Grace")
    fill_with_data(client)
    fill_with_data(other)
    with session_factory() as db:
        mine, theirs = rows_of_user(db, 1), rows_of_user(db, 2)
        turns_before = db.scalar(select(func.count()).select_from(Base.metadata.tables["interview_turns"]))
    assert all(mine.values()), mine  # every user table had rows to delete

    res = client.request("DELETE", "/api/auth/me", json={"password": TEST_PASSWORD})
    assert res.status_code == 204
    assert 'underhood_refresh=""' in refresh_cookie(res)

    with session_factory() as db:
        assert set(rows_of_user(db, 1).values()) == {0}
        assert rows_of_user(db, 2) == theirs
        turns_after = db.scalar(select(func.count()).select_from(Base.metadata.tables["interview_turns"]))
        assert turns_after == turns_before / 2  # only the other user's interview turns remain
        assert db.scalar(select(func.count()).select_from(Base.metadata.tables["lesson_variants"])) == 1
    assert client.get("/api/auth/me").json()["code"] == "auth_required"
    assert login(client, "ada@example.com").status_code == 401
    assert other.get("/api/auth/me").status_code == 200


def test_deleting_the_account_needs_the_right_password(client):
    res = client.request("DELETE", "/api/auth/me", json={"password": "not my password"})
    assert res.status_code == 401
    assert res.json()["code"] == "invalid_credentials"
    assert client.get("/api/auth/me").status_code == 200
