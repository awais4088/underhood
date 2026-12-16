"""Test setup: a temporary database, small fake tracks, a fake LLM and signed-in clients.

`client` is signed in as the first account (user id 1); `new_client` signs up more users on the same
app; `anon_client` is signed out.

Tracks: two languages (alpha, beta) and two skill tracks: one whose runner executes queries
(gamma) and one without a runner (delta), whose practice is AI-reviewed tasks.

API tests use fake content so they don't depend on the real curriculum files;
test_content.py checks the real ones.
"""

import json
import re
from pathlib import Path

import pytest
from argon2 import PasswordHasher
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from app.ai.client import AINotConfiguredError, AIReplyCutOffError, get_llm
from app.content.registry import get_registry
from app.core import security
from app.core.config import get_settings
from app.core.db import get_db, init_db, make_engine
from app.main import create_app

TEST_PASSWORD = "correct horse battery"

LANGUAGE_YAML = """\
id: {id}
name: {name}
track_name: {name} Engineering
tagline: Test track.
description: A fake language for tests.
color: "#123456"
editor:
  mode: {id}
  file_extension: .{id}
  runner: {id}
ai:
  code_fence: {id}
  expertise: An expert in {name}.
  runtime_context: {name} runs on a test runtime.
  conventions: [Be precise.]
  never_confuse: [Do not mix languages.]
"""

CURRICULUM_YAML = """\
modules:
  - id: basics
    title: Basics
    category: foundations
    description: The basics.
    topics:
      - id: first
        title: First Topic
        level: beginner
        summary: The first thing.
        subtopics: [a, b]
        hands_on: true
      - id: second
        title: Second Topic
        level: intermediate
        summary: The second thing.
        subtopics: [c]
  - id: deeper
    title: Deeper
    category: internals
    description: Deeper things.
    topics:
      - id: third
        title: Third Topic
        level: advanced
        summary: The third thing.
        subtopics: [d]
        hands_on: true
"""

SKILL_YAML = """\
id: {id}
kind: skill
name: {name}
track_name: {name} and Friends
tagline: Test skill track.
description: A fake skill track for tests.
color: "#654321"
editor:
  mode: {mode}
  file_extension: .{mode}
  runner: {runner}
ai:
  code_fence: {mode}
  expertise: An expert in {name}.
  runtime_context: {name} works on test machines.
  conventions: [Be precise.]
  never_confuse: [Do not mix tools.]
"""

SKILL_CURRICULUM_YAML = """\
modules:
  - id: basics
    title: Basics
    category: foundations
    description: The basics.
    topics:
      - id: first
        title: First Skill Topic
        level: beginner
        summary: The first thing.
        subtopics: [a, b]
        hands_on: true
      - id: second
        title: Second Skill Topic
        level: intermediate
        summary: The second thing.
        subtopics: [c]
      - id: reviewed
        title: Reviewed Skill Topic
        level: intermediate
        summary: A hands-on topic that the runner can't check.
        subtopics: [e]
        hands_on: true
        practice: review
  - id: containers
    title: Containers
    category: containers
    description: Shipping things.
    topics:
      - id: third
        title: Third Skill Topic
        level: advanced
        summary: The third thing.
        subtopics: [d]
        hands_on: true
"""

# (id, name, editor mode, runner) of the skill tracks
SKILL_TRACKS = [("gamma", "Gamma", "query", "sql"), ("delta", "Delta", "conf", "null")]
QUERY_TRACK, REVIEW_TRACK = "gamma", "delta"

MC_COUNT, SHORT_COUNT = 7, 3


class FakeLLM:
    """Returns canned responses, chosen by what the prompt asks for."""

    model = "fake"

    def __init__(self) -> None:
        self.calls: list[str] = []  # kind of each call
        self.short_answer_score = 1.0
        self.competency_score = 85.0
        self.task_point_score = 0.5
        self.configured = True
        self.last_messages: list[dict] = []
        self.overrides: dict[str, str] = {}  # call kind -> raw reply to return instead
        # call kind -> how many of the next calls of that kind are cut off at the output limit
        self.cut_offs: dict[str, int] = {}
        self.calls_messages: list[list[dict]] = []  # the messages of every call, in order
        self.queued: dict[str, list[str]] = {}  # call kind -> raw replies for the next calls, in order

    def complete(self, messages, *, json_output=False, temperature=0.4, **options):
        if not self.configured:
            raise AINotConfiguredError("No AI provider configured.")
        self.last_messages = messages
        self.calls_messages.append(messages)
        reply = self._canned_reply(messages)
        kind = self.calls[-1]
        if self.cut_offs.get(kind, 0) > 0:
            self.cut_offs[kind] -= 1
            raise AIReplyCutOffError(f"fake {kind} reply cut off at the output limit")
        if self.queued.get(kind):
            return self.queued[kind].pop(0)
        return self.overrides.get(kind, reply)

    def _canned_reply(self, messages) -> str:
        system = messages[0]["content"] if messages and messages[0]["role"] == "system" else ""
        last = messages[-1]["content"]

        if "Interpret this onboarding conversation" in last:
            self.calls.append("interpret")
            return json.dumps(
                {
                    "status": "ready",
                    "question": None,
                    "experience": "fresher",
                    "goal": "interview_prep",
                    "focus": "backend",
                    "tracks": ["alpha"],
                    "requested_unavailable": [],
                    "summary": "You're a fresher aiming for a backend job, new to Alpha.",
                }
            )
        if "Pick the learning path for this learner" in last:
            self.calls.append("path")
            ids = re.findall(r"^- (\S+) \|", last, re.MULTILINE)
            _low, high = (int(n) for n in re.search(r"Pick between (\d+) and (\d+) topics", last).groups())
            ids = ids[:high]
            third = max(1, len(ids) // 3)
            chunks = [ids[:third], ids[third : 2 * third], ids[2 * third :]]
            return json.dumps(
                {
                    "stages": [
                        {"title": f"Stage {n + 1}", "summary": "A step.", "topic_ids": chunk}
                        for n, chunk in enumerate(chunks)
                    ],
                    "rationale": "You need these.",
                }
            )
        if "lesson for this topic of the" in last:
            self.calls.append("lesson")
            return "## Why it matters\n\nBecause."
        if "Create a topic assessment" in last:
            self.calls.append("assessment")
            questions = [
                {
                    "type": "multiple_choice",
                    "kind": "concept",
                    "prompt": f"MC {i}?",
                    "code": None,
                    "options": ["right", "wrong", "wrong", "wrong"],
                    "correct_index": 0,
                    "explanation": "Because.",
                }
                for i in range(MC_COUNT)
            ] + [
                {
                    "type": "short_answer",
                    "kind": "scenario",
                    "prompt": f"Explain {i}.",
                    "code": None,
                    "rubric": "Key points.",
                    "explanation": "Model answer.",
                }
                for i in range(SHORT_COUNT)
            ]
            return "```json\n" + json.dumps({"questions": questions}) + "\n```"
        if "Grade these short answers" in last:
            self.calls.append("grading")
            indices = [int(i) for i in re.findall(r'"index": (\d+)', last)]
            return json.dumps(
                {
                    "grades": [
                        {"index": i, "score": self.short_answer_score, "feedback": "ok"} for i in indices
                    ]
                }
            )
        if "Create one SQL query challenge" in last:
            self.calls.append("query_challenge")
            return json.dumps(
                {
                    "title": "Top customers",
                    "description": "List customers.",
                    "setup_sql": "CREATE TABLE c (id int, name text); INSERT INTO c VALUES (1, 'a');",
                    "starter_query": "SELECT",
                    "ordered": "false",
                    "tests": [
                        {"name": "Base", "expected_columns": ["id", "name"], "expected_rows": [[1, "a"]]},
                        {
                            "name": "As objects",
                            "setup_sql": "INSERT INTO c VALUES (2, 'b');",
                            "expected_rows": [{"id": 1, "name": "a"}, {"id": 2, "name": "b"}],
                        },
                    ],
                    "hints": "Use SELECT.",
                    "solution": "SELECT id, name FROM c;",
                    "solution_explanation": "Select both columns.",
                }
            )
        if "Create one hands-on practice task" in last:
            self.calls.append("review_task")
            return json.dumps(
                {
                    "title": "Write a config",
                    "description": "Write a config that does X.",
                    "answer_syntax": "YAML",
                    "starter": "# config",
                    "rubric": ["Sets X", {"requirement": "Pins versions"}, "No secrets"],
                    "hints": ["Think about X."],
                    "reference_answer": "x: 1",
                }
            )
        if "Review this answer to a hands-on task" in last:
            self.calls.append("task_review")
            count = len(
                json.loads(last.split("(JSON data):\n", 1)[1].split("\n\nReturn only JSON")[0])["rubric"]
            )
            return json.dumps(
                {
                    "grades": [
                        {"index": i, "score": self.task_point_score, "feedback": "ok"} for i in range(count)
                    ],
                    "summary": "Decent.",
                    "improved_answer": "x: 2",
                }
            )
        if "Create one coding challenge" in last:
            self.calls.append("challenge")
            return json.dumps(
                {
                    "title": "Add",
                    "description": "Add two numbers.",
                    "function_name": "add",
                    "starter_code": "def add(a, b):\n    pass",
                    "tests": [
                        {"args": [1, 2], "expected": 3},
                        {"args": [0, 0], "expected": 0},
                        {"args": [-1, 1], "expected": 0},
                        {"args": [2, 2], "expected": 4},
                    ],
                    "hints": ["Use +."],
                    "solution_explanation": "Return a + b.",
                }
            )
        if "Evaluate this technical interview" in last:
            self.calls.append("evaluation")
            topic_ids = re.findall(r'"topic_id": "([^"]+)"', last)
            return json.dumps(
                {
                    "competencies": {
                        k: self.competency_score
                        for k in [
                            "technical_accuracy",
                            "conceptual_understanding",
                            "depth_of_explanation",
                            "practical_application",
                            "problem_solving",
                            "internal_implementation",
                            "tradeoffs",
                        ]
                    },
                    # first concept strong, the rest weak, to test per-concept scores
                    "topic_scores": [
                        {"topic_id": t, "score": 90 if i == 0 else 50} for i, t in enumerate(topic_ids)
                    ],
                    "summary": "Solid.",
                    "strengths": ["Clear"],
                    "weaknesses": ["Depth"],
                    "incorrect_or_incomplete": [{"question": "Q1", "issue": "Missed X"}],
                    "ideal_answers": [{"question": "Q1", "answer": "X"}],
                    "recommendations": ["Study X"],
                }
            )
        if "conducting a realistic technical interview" in system:
            self.calls.append("question")
            n = sum(1 for m in messages if m["role"] == "assistant") + 1
            return f"Question {n}?"
        if "mentor" in system:
            self.calls.append("mentor")
            return "Mentor reply."
        raise AssertionError(f"Unexpected prompt: {last[:200]}")


@pytest.fixture
def content_dir(tmp_path: Path) -> Path:
    root = tmp_path / "languages"
    for lang_id, name in [("alpha", "Alpha"), ("beta", "Beta")]:
        d = root / lang_id
        d.mkdir(parents=True)
        (d / "language.yaml").write_text(LANGUAGE_YAML.format(id=lang_id, name=name))
        (d / "curriculum.yaml").write_text(CURRICULUM_YAML)
    for track_id, name, mode, runner in SKILL_TRACKS:
        d = root / track_id
        d.mkdir(parents=True)
        (d / "language.yaml").write_text(SKILL_YAML.format(id=track_id, name=name, mode=mode, runner=runner))
        (d / "curriculum.yaml").write_text(SKILL_CURRICULUM_YAML)
    return root


@pytest.fixture
def settings_env(monkeypatch, content_dir, tmp_path):
    monkeypatch.setenv("CONTENT_DIR", str(content_dir))
    monkeypatch.setenv("LLM_API_KEY", "test-key")
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.setenv("JWT_SECRET", "test-secret-that-is-long-enough-for-hs256")
    monkeypatch.setenv("COOKIE_SECURE", "false")  # the test client talks plain http
    get_settings.cache_clear()
    get_registry.cache_clear()
    yield
    get_settings.cache_clear()
    get_registry.cache_clear()


@pytest.fixture
def fake_llm() -> FakeLLM:
    return FakeLLM()


@pytest.fixture
def session_factory(settings_env, tmp_path):
    """Opens sessions on the test database, for tests that read or write rows directly."""
    engine = make_engine(f"sqlite:///{tmp_path / 'test.db'}")
    init_db(bind=engine)
    yield sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    engine.dispose()


@pytest.fixture(autouse=True)
def fast_password_hashing(monkeypatch):
    """Argon2 with production parameters takes tens of milliseconds per hash; tests don't need that."""
    monkeypatch.setattr(security, "_hasher", PasswordHasher(time_cost=1, memory_cost=1024, parallelism=1))


@pytest.fixture
def test_app(session_factory, fake_llm):
    def override_db():
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app = create_app()
    app.dependency_overrides[get_db] = override_db
    app.dependency_overrides[get_llm] = lambda: fake_llm
    return app


@pytest.fixture
def anon_client(test_app) -> TestClient:
    return TestClient(test_app)


def sign_up(client: TestClient, email: str, name: str = "Ada", password: str = TEST_PASSWORD) -> dict:
    """Create an account through the API and send its access token on every later request."""
    res = client.post(
        "/api/auth/signup", json={"name": name, "email": email, "password": password, "accept_terms": True}
    )
    assert res.status_code == 201, res.text
    session = res.json()
    client.headers["Authorization"] = f"Bearer {session['access_token']}"
    return session


@pytest.fixture
def new_client(test_app):
    """Makes another signed-in client (a new account) on the same app."""

    def make(email: str, name: str = "Ada") -> TestClient:
        client = TestClient(test_app)
        sign_up(client, email, name)
        return client

    return make


@pytest.fixture
def client(new_client) -> TestClient:
    """Signed in as the first account, user id 1."""
    return new_client("ada@example.com")


def start_interview(client, lang: str, topic_ids: list[str]) -> dict:
    res = client.post(f"/api/languages/{lang}/interviews", json={"topic_ids": topic_ids})
    assert res.status_code == 201, res.text
    return res.json()


def answer_all_questions(client, interview: dict) -> dict:
    while interview["status"] == "in_progress":
        res = client.post(f"/api/interviews/{interview['id']}/answer", json={"content": "My answer."})
        assert res.status_code == 200, res.text
        interview = res.json()
    return interview


def pass_assessment(client, lang: str, topic: str) -> dict:
    a = client.post(f"/api/languages/{lang}/topics/{topic}/assessments").json()
    answers = [0 if q["type"] == "multiple_choice" else "A full answer." for q in a["questions"]]
    res = client.post(f"/api/assessments/{a['id']}/submit", json={"answers": answers}).json()
    assert res["passed"], res
    return res
