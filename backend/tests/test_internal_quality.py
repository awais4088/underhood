"""Internal users get the best results: the complete lesson edition, and an AI client with deeper
reasoning that never drops to a smaller fallback model."""

import pytest

from app.ai.client import OpenAICompatibleClient
from app.ai.prompts import lesson_messages
from app.content.registry import ContentRegistry
from app.core.config import get_settings
from app.core.deps import get_request_llm
from app.core.learner import AudienceBand
from app.models import User
from tests.test_profile import LESSON, lesson_calls, set_profile


def make_internal(session_factory, user_id=1):
    with session_factory() as db:
        db.get(User, user_id).is_internal = True
        db.commit()


@pytest.fixture
def tracks(content_dir):
    return ContentRegistry.load(content_dir)


def test_complete_lessons_ask_for_full_depth(tracks):
    ref = tracks.get("alpha").require_topic("first")
    prompt = lesson_messages(tracks.get("alpha"), ref, audience=AudienceBand.complete)[-1]["content"]
    assert "complete edition" in prompt
    assert "1,200-2,000 words" in prompt
    assert "5 questions" in prompt
    condensed = lesson_messages(tracks.get("alpha"), ref, audience=AudienceBand.complete, condensed=True)
    assert "450-700 words" in condensed[-1]["content"]


def test_internal_users_read_the_complete_edition_regardless_of_profile(
    client, new_client, fake_llm, session_factory
):
    set_profile(client, experience="student")
    make_internal(session_factory)
    learner = new_client("learner@example.com")
    set_profile(learner, experience="student")

    assert client.get(LESSON).status_code == 200
    assert learner.get(LESSON).status_code == 200
    complete, beginner = lesson_calls(fake_llm)
    assert "complete edition" in complete
    assert "define every term" in beginner


def openai_client():
    return OpenAICompatibleClient(
        "https://ai.test/v1", "key", "big", timeout=1, fallback_models=("small",), reasoning_effort="low"
    )


def test_internal_users_get_deeper_reasoning_and_prefer_the_main_model():
    base = openai_client()
    best = get_request_llm(User(id=1, is_internal=True), base, get_settings())
    assert best.reasoning_effort == get_settings().llm_internal_reasoning_effort
    assert best.wait_before_fallback and best.fallback_models == ("small",)
    # The shared client is untouched.
    assert base.reasoning_effort == "low" and not base.wait_before_fallback


def test_learners_keep_the_shared_client():
    base = openai_client()
    assert get_request_llm(User(id=2, is_internal=False), base, get_settings()) is base
