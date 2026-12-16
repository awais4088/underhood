"""Acceptance criteria for the real curriculum: it loads, and every language track
has comparable breadth (no language is a reduced add-on to another)."""

import ast
import io
import tokenize
from pathlib import Path

import pytest

from app.content.registry import ContentRegistry
from app.content.schemas import ALIGNED_CATEGORIES, ModuleCategory

BACKEND = Path(__file__).resolve().parents[1]
CONTENT = BACKEND / "content" / "languages"
APP = BACKEND / "app"

MIN_MODULES = 20
MIN_TOPICS = 100
PARITY_RATIO = 0.85  # smallest / largest count, per measure

missing = [d.name for d in CONTENT.iterdir() if d.is_dir() and not (d / "curriculum.yaml").is_file()]
pytestmark_skip = pytest.mark.skipif(bool(missing), reason=f"curriculum.yaml not written yet for: {missing}")


@pytest.fixture(scope="module")
def registry() -> ContentRegistry:
    return ContentRegistry.load(CONTENT)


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
def test_each_language_is_comprehensive(registry):
    for track in registry.languages:
        c = counts(track)
        assert c["modules"] >= MIN_MODULES, f"{track.id}: {c}"
        assert c["topics"] >= MIN_TOPICS, f"{track.id}: {c}"


@pytestmark_skip
def test_each_language_covers_every_category(registry):
    for track in registry.languages:
        used = {m.category for m in track.curriculum.modules}
        assert used == set(ModuleCategory), f"{track.id} is missing {set(ModuleCategory) - used}"


@pytestmark_skip
@pytest.mark.parametrize("measure", ["modules", "topics", "subtopics"])
def test_languages_have_comparable_breadth(registry, measure):
    values = {t.id: counts(t)[measure] for t in registry.languages}
    ratio = min(values.values()) / max(values.values())
    assert ratio >= PARITY_RATIO, f"{measure} not at parity: {values} (ratio {ratio:.2f})"


@pytestmark_skip
@pytest.mark.parametrize("category", sorted(ALIGNED_CATEGORIES))
def test_aligned_sections_match_across_languages(registry, category):
    """OOP and DSA sections have the same modules and topics (same ids, same order) in every
    language, so learners can compare them side by side. Subtopics may differ per language."""

    def outline(track):
        return [(m.id, [t.id for t in m.topics]) for m in track.curriculum.modules if m.category == category]

    outlines = {t.id: outline(t) for t in registry.languages}
    reference_id, reference = next(iter(outlines.items()))
    assert reference, f"{reference_id} has no '{category}' modules"
    for lang_id, other in outlines.items():
        assert other == reference, f"'{category}' sections differ: {reference_id} vs {lang_id}"


@pytestmark_skip
def test_every_level_is_taught(registry):
    for track in registry.languages:
        levels = {t.topic.level.value for t in track.topics}
        assert levels == {"beginner", "intermediate", "advanced"}, f"{track.id}: {levels}"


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


def test_backend_code_has_no_language_specific_branching(registry):
    """All language knowledge lives in content/; code must treat every language the same."""
    forbidden = forbidden_language_words(registry)
    offenders = [
        f"{path.relative_to(BACKEND)}:{line}: {token}"
        for path in APP.rglob("*.py")
        for line, token in language_references(path.read_text(), forbidden)
    ]
    assert not offenders, "\n".join(offenders)
