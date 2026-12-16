"""Module prerequisites (content validation) and unlock rules."""

from pathlib import Path

import pytest

from app.content.registry import ContentError, LanguageTrack
from app.content.schemas import Curriculum, LanguageManifest
from app.services.progress import compute_unlocks

MANIFEST = LanguageManifest.model_validate(
    {
        "id": "alpha",
        "name": "Alpha",
        "track_name": "Alpha Engineering",
        "tagline": "t",
        "description": "d",
        "color": "#000000",
        "editor": {"mode": "alpha", "file_extension": ".a", "runner": None},
        "ai": {"expertise": "e", "runtime_context": "r", "code_fence": "alpha"},
    }
)


def module(module_id: str, topics: list[str], prerequisites=None) -> dict:
    data = {
        "id": module_id,
        "title": module_id.title(),
        "category": "foundations",
        "description": "d",
        "topics": [
            {"id": t, "title": t, "level": "beginner", "summary": "s", "subtopics": ["x"]} for t in topics
        ],
    }
    if prerequisites is not None:
        data["prerequisites"] = prerequisites
    return data


def track(*modules: dict) -> LanguageTrack:
    curriculum = Curriculum.model_validate({"modules": list(modules)})
    return LanguageTrack(manifest=MANIFEST, curriculum=curriculum, directory=Path("."))


def unlocked_topics(t: LanguageTrack, passed: set[str], sequential: bool = True) -> list[str]:
    _, topics = compute_unlocks(t, passed, sequential)
    return [tid for tid, open_ in topics.items() if open_]


def unlocked_modules(t: LanguageTrack, passed: set[str]) -> list[str]:
    modules, _ = compute_unlocks(t, passed, True)
    return [mid for mid, m in modules.items() if m.unlocked]


# ---------------------------------------------------------------- validation


@pytest.mark.parametrize(
    ("prereqs", "message"),
    [
        (["b"], "the module itself"),
        (["c"], "a later module"),
        (["nope"], "an unknown module"),
    ],
)
def test_invalid_prerequisites_are_rejected(prereqs, message):
    with pytest.raises(ContentError, match=message):
        track(module("a", ["a1"]), module("b", ["b1"], prereqs), module("c", ["c1"]))


def test_prerequisites_resolve_with_default_chain():
    t = track(
        module("a", ["a1"]), module("b", ["b1"]), module("c", ["c1"], []), module("d", ["d1"], ["a", "c"])
    )
    assert [t.prerequisites(m) for m in "abcd"] == [[], ["a"], [], ["a", "c"]]


# ---------------------------------------------------------------- unlocking


def test_default_chain_is_sequential_across_modules():
    t = track(module("a", ["a1", "a2"]), module("b", ["b1", "b2"]))
    assert unlocked_topics(t, set()) == ["a1"]
    assert unlocked_topics(t, {"a1"}) == ["a1", "a2"]
    assert unlocked_modules(t, {"a1"}) == ["a"]
    assert unlocked_topics(t, {"a1", "a2"}) == ["a1", "a2", "b1"]
    assert unlocked_modules(t, {"a1", "a2"}) == ["a", "b"]


def test_empty_prerequisites_open_from_start():
    t = track(module("a", ["a1", "a2"]), module("dsa", ["d1", "d2"], []))
    assert unlocked_topics(t, set()) == ["a1", "d1"]
    assert unlocked_modules(t, set()) == ["a", "dsa"]


def test_explicit_prerequisites_wait_for_every_listed_module():
    t = track(
        module("a", ["a1"]),
        module("b", ["b1"], []),
        module("c", ["c1"]),  # default: after b
        module("oop", ["o1", "o2"], ["a", "b"]),
    )
    assert "oop" not in unlocked_modules(t, {"a1"})
    assert "oop" not in unlocked_modules(t, {"b1"})
    assert "oop" in unlocked_modules(t, {"a1", "b1"})
    assert unlocked_topics(t, {"a1", "b1"}) == ["a1", "b1", "c1", "o1"]


def test_topics_are_sequential_within_a_module():
    t = track(module("a", ["a1", "a2", "a3"]))
    assert unlocked_topics(t, {"a1"}) == ["a1", "a2"]
    assert unlocked_topics(t, {"a1", "a2"}) == ["a1", "a2", "a3"]


def test_passed_topic_stays_unlocked():
    t = track(module("a", ["a1", "a2"]), module("b", ["b1"]))
    # b1 passed although a2 was not (e.g. passed before the curriculum changed)
    assert "b1" in unlocked_topics(t, {"a1", "b1"})


def test_sequential_unlock_off_opens_everything():
    t = track(module("a", ["a1", "a2"]), module("b", ["b1"]))
    assert unlocked_topics(t, set(), sequential=False) == ["a1", "a2", "b1"]
