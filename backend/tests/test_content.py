"""Acceptance criteria for the real curriculum: it loads, and every language track
has comparable breadth (no language is a reduced add-on to another).

Breadth, category coverage and the aligned OOP/DSA sections are rules among language tracks
(kind: language). Skill tracks (kind: skill) have their own, smaller minimums and are not
compared with languages; the structural checks (loading, levels, hands-on topics) apply to all."""

import ast
import io
import tokenize
from pathlib import Path

import pytest

from app.content.registry import RESERVED_TRACK_IDS, ContentError, ContentRegistry
from app.content.schemas import ALIGNED_CATEGORIES, LANGUAGE_CATEGORIES, QUERY_RUNNERS, ModuleCategory
from app.core.learner import Focus

BACKEND = Path(__file__).resolve().parents[1]
CONTENT = BACKEND / "content" / "languages"
APP = BACKEND / "app"

MIN_MODULES = 20
MIN_TOPICS = 100
MIN_SKILL_MODULES = 8
MIN_SKILL_TOPICS = 40
PARITY_RATIO = 0.85  # smallest / largest count, per measure

missing = [d.name for d in CONTENT.iterdir() if d.is_dir() and not (d / "curriculum.yaml").is_file()]
pytestmark_skip = pytest.mark.skipif(bool(missing), reason=f"curriculum.yaml not written yet for: {missing}")


@pytest.fixture(scope="module")
def registry() -> ContentRegistry:
    return ContentRegistry.load(CONTENT)


@pytest.fixture(scope="module")
def language_tracks(registry):
    return [t for t in registry.languages if t.is_language]


@pytest.fixture(scope="module")
def skill_tracks(registry):
    return [t for t in registry.languages if not t.is_language]


def counts(track):
    modules = track.curriculum.modules
    topics = [t for m in modules for t in m.topics]
    return {
        "modules": len(modules),
        "topics": len(topics),
        "subtopics": sum(len(t.subtopics) for t in topics),
    }


@pytestmark_skip
def test_content_loads(registry):
    assert len(registry.languages) >= 2


@pytestmark_skip
def test_each_language_is_comprehensive(language_tracks):
    for track in language_tracks:
        c = counts(track)
        assert c["modules"] >= MIN_MODULES, f"{track.id}: {c}"
        assert c["topics"] >= MIN_TOPICS, f"{track.id}: {c}"


@pytestmark_skip
def test_each_skill_track_is_substantial(skill_tracks):
    for track in skill_tracks:
        c = counts(track)
        assert c["modules"] >= MIN_SKILL_MODULES, f"{track.id}: {c}"
        assert c["topics"] >= MIN_SKILL_TOPICS, f"{track.id}: {c}"


@pytestmark_skip
def test_each_language_covers_every_category(language_tracks):
    for track in language_tracks:
        used = {m.category for m in track.curriculum.modules}
        assert used >= LANGUAGE_CATEGORIES, f"{track.id} is missing {LANGUAGE_CATEGORIES - used}"


@pytestmark_skip
def test_every_track_has_hands_on_and_conceptual_topics(registry):
    """Practice and code questions only come from hands-on topics; a track without any would never
    get a coding/practice score, and one with only hands-on topics forces code everywhere."""
    for track in registry.languages:
        hands_on = sum(1 for ref in track.topics if ref.topic.hands_on)
        assert 0 < hands_on < len(track.topics), f"{track.id}: {hands_on} of {len(track.topics)} hands-on"


@pytestmark_skip
@pytest.mark.parametrize("measure", ["modules", "topics", "subtopics"])
def test_languages_have_comparable_breadth(language_tracks, measure):
    values = {t.id: counts(t)[measure] for t in language_tracks}
    ratio = min(values.values()) / max(values.values())
    assert ratio >= PARITY_RATIO, f"{measure} not at parity: {values} (ratio {ratio:.2f})"


@pytestmark_skip
@pytest.mark.parametrize("category", sorted(ALIGNED_CATEGORIES))
def test_aligned_sections_match_across_languages(language_tracks, category):
    """OOP and DSA sections have the same modules and topics (same ids, same order) in every
    language, so learners can compare them side by side. Subtopics may differ per language."""

    def outline(track):
        return [(m.id, [t.id for t in m.topics]) for m in track.curriculum.modules if m.category == category]

    outlines = {t.id: outline(t) for t in language_tracks}
    reference_id, reference = next(iter(outlines.items()))
    assert reference, f"{reference_id} has no '{category}' modules"
    for lang_id, other in outlines.items():
        assert other == reference, f"'{category}' sections differ: {reference_id} vs {lang_id}"


@pytestmark_skip
def test_every_level_is_taught(registry):
    for track in registry.languages:
        levels = {t.topic.level.value for t in track.topics}
        assert levels == {"beginner", "intermediate", "advanced"}, f"{track.id}: {levels}"


def test_no_track_uses_a_reserved_id(registry):
    """Track ids are the first segment of app URLs (/<track_id>/...): they can't be an app page."""
    assert {"home", "login", "signup", "logout", "account", "api", "catalog"} <= RESERVED_TRACK_IDS
    assert not {t.id for t in registry.languages} & RESERVED_TRACK_IDS


@pytest.mark.parametrize("reserved_id", sorted(RESERVED_TRACK_IDS))
def test_a_track_with_a_reserved_id_does_not_load(tmp_path, reserved_id):
    source = next(d for d in sorted(CONTENT.iterdir()) if (d / "curriculum.yaml").is_file())
    track = tmp_path / reserved_id
    track.mkdir()
    manifest = (source / "language.yaml").read_text().replace(f"id: {source.name}", f"id: {reserved_id}", 1)
    (track / "language.yaml").write_text(manifest)
    (track / "curriculum.yaml").write_text((source / "curriculum.yaml").read_text())
    with pytest.raises(ContentError, match="reserved"):
        ContentRegistry.load(tmp_path)


def forbidden_language_words(registry: ContentRegistry) -> set[str]:
    """Every word that would tie code to one language: ids, names and editor file
    extensions (with and without the dot), lower-cased. Built from the content, so a
    newly added language is covered automatically."""
    words = set()
    for track in registry.languages:
        extension = track.manifest.editor.file_extension
        words |= {track.id, track.manifest.name, extension, extension.lstrip(".")}
    return {w.lower() for w in words if w}


def language_references(source: str, forbidden: set[str]) -> list[tuple[int, str]]:
    """(line, token) for each identifier or string literal that names a language.
    Comments are ignored, and a longer string only matches if it is exactly the word."""
    found = []
    for token in tokenize.generate_tokens(io.StringIO(source).readline):
        if token.type == tokenize.NAME:
            value = token.string
        elif token.type == tokenize.STRING:
            value = ast.literal_eval(token.string)  # bytes literals are skipped below
        elif token.type == tokenize.FSTRING_MIDDLE:
            value = token.string
        else:
            continue
        if isinstance(value, str) and value.strip().lower() in forbidden:
            found.append((token.start[0], token.string))
    return found


def test_language_reference_detector_catches_literals_and_identifiers():
    forbidden = {"python", ".py", "py"}
    source = 'if lang == "Python":\n    python = 1\next = ".py"\n# python in a comment is fine\nx = "a python lib"\n'
    assert [line for line, _ in language_references(source, forbidden)] == [1, 2, 3]


# The content schema defines the vocabulary content files use: module category values (a skill
# track's file extension can equal one, e.g. a query track and the category of its SQL modules)
# and the runner ids with their own practice format. Naming them there is not branching on a track.
SCHEMA_FILE = APP / "content" / "schemas.py"
SCHEMA_VOCABULARY = {c.value for c in ModuleCategory} | {c.name for c in ModuleCategory} | QUERY_RUNNERS


# Likewise the learner profile's focus ids (a focus such as "devops" can equal a track id).
LEARNER_FILE = APP / "core" / "learner.py"
LEARNER_VOCABULARY = {f.value for f in Focus} | {f.name for f in Focus}


def _is_schema_vocabulary(path: Path, token: str) -> bool:
    vocabulary = {SCHEMA_FILE: SCHEMA_VOCABULARY, LEARNER_FILE: LEARNER_VOCABULARY}.get(path)
    if vocabulary is None:
        return False
    value = ast.literal_eval(token) if token[0] in "\"'" else token
    return value in vocabulary


def test_backend_code_has_no_language_specific_branching(registry):
    """All track knowledge lives in content/; code must treat every track the same."""
    forbidden = forbidden_language_words(registry)
    offenders = [
        f"{path.relative_to(BACKEND)}:{line}: {token}"
        for path in APP.rglob("*.py")
        for line, token in language_references(path.read_text(), forbidden)
        if not _is_schema_vocabulary(path, token)
    ]
    assert not offenders, "\n".join(offenders)
