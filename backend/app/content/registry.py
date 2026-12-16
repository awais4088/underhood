"""Loads every track (language or skill) under content/languages/ once and serves it from memory."""

from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

import yaml

from app.content.schemas import (
    ALIGNED_CATEGORIES,
    LANGUAGE_KIND,
    QUERY_RUNNERS,
    Curriculum,
    LanguageManifest,
    Module,
    PracticeFormat,
    Topic,
)
from app.core.config import get_settings
from app.core.errors import NotFoundError


class ContentError(Exception):
    pass


# Track ids become the first segment of frontend URLs (/<track_id>/...), so they must not collide with
# the app's own pages or the API (docs/AUTH.md).
RESERVED_TRACK_IDS = frozenset(
    {
        "home",
        "login",
        "signup",
        "logout",
        "account",
        "api",
        "catalog",
        "settings",
        "onboarding",
        "terms",
        "privacy",
    }
)


@dataclass(frozen=True)
class TopicRef:
    """A topic plus where it sits in its track."""

    topic: Topic
    module: Module
    index: int  # position in the whole track, 0-based


@dataclass
class LanguageTrack:
    manifest: LanguageManifest
    curriculum: Curriculum
    directory: Path
    _topics: dict[str, TopicRef] = field(default_factory=dict)
    _ordered: list[TopicRef] = field(default_factory=list)
    _modules: dict[str, Module] = field(default_factory=dict)
    _prerequisites: dict[str, list[str]] = field(default_factory=dict)

    def __post_init__(self) -> None:
        for module in self.curriculum.modules:
            for topic in module.topics:
                if topic.id in self._topics:
                    raise ContentError(f"{self.id}: duplicate topic id '{topic.id}'")
                ref = TopicRef(topic=topic, module=module, index=len(self._ordered))
                self._topics[topic.id] = ref
                self._ordered.append(ref)
        module_ids = [m.id for m in self.curriculum.modules]
        if len(module_ids) != len(set(module_ids)):
            raise ContentError(f"{self.id}: duplicate module ids")
        self._modules = {m.id: m for m in self.curriculum.modules}
        self._prerequisites = self._resolve_prerequisites()
        self._check_practice_overrides()

    def _check_practice_overrides(self) -> None:
        """A topic can switch to AI-reviewed tasks, but not to a runner the track doesn't have."""
        for ref in self._ordered:
            practice = ref.topic.practice
            if practice not in (None, PracticeFormat.review, self.practice_format):
                raise ContentError(
                    f"{self.id}: topic '{ref.topic.id}' sets practice '{practice}', but this track's "
                    f"runner gives '{self.practice_format}'. Only 'review' can be set per topic."
                )

    def _resolve_prerequisites(self) -> dict[str, list[str]]:
        """Module id -> ids of modules that must be complete first.

        Prerequisites must name earlier modules in the file, which also rules out
        self-references and cycles.
        """
        resolved: dict[str, list[str]] = {}
        earlier: list[str] = []
        for module in self.curriculum.modules:
            if module.prerequisites is None:
                resolved[module.id] = earlier[-1:]  # the previous module, or none for the first
            else:
                for prereq in module.prerequisites:
                    if prereq not in earlier:
                        raise ContentError(self._bad_prerequisite_message(module.id, prereq))
                resolved[module.id] = list(dict.fromkeys(module.prerequisites))
            earlier.append(module.id)
        return resolved

    def _bad_prerequisite_message(self, module_id: str, prereq: str) -> str:
        if prereq == module_id:
            problem = "the module itself"
        elif prereq in self._modules:
            problem = "a later module"
        else:
            problem = "an unknown module"
        return (
            f"{self.id}: module '{module_id}' lists prerequisite '{prereq}', which is {problem}. "
            "Prerequisites must be earlier modules in the same file."
        )

    @property
    def id(self) -> str:
        return self.manifest.id

    @property
    def is_language(self) -> bool:
        """A programming-language track (comparisons and aligned sections apply), not a skill track."""
        return self.manifest.kind == LANGUAGE_KIND

    @property
    def practice_format(self) -> PracticeFormat:
        """What practice looks like here, from `editor.runner`: no runner means AI-reviewed tasks."""
        runner = self.manifest.editor.runner
        if runner is None:
            return PracticeFormat.review
        return PracticeFormat.query if runner in QUERY_RUNNERS else PracticeFormat.function

    def topic_practice_format(self, ref: TopicRef) -> PracticeFormat | None:
        """Practice format of one topic: the topic's override, else the track's. None for a
        conceptual topic, which has no practice."""
        if not ref.topic.hands_on:
            return None
        return ref.topic.practice or self.practice_format

    @property
    def topics(self) -> list[TopicRef]:
        return self._ordered

    def get_topic(self, topic_id: str) -> TopicRef | None:
        return self._topics.get(topic_id)

    def require_topic(self, topic_id: str) -> TopicRef:
        """The topic, or NotFoundError (404) if this track has no such topic."""
        ref = self.get_topic(topic_id)
        if ref is None:
            raise NotFoundError("We couldn't find that topic. Pick one from the track's list.")
        return ref

    def get_module(self, module_id: str) -> Module | None:
        return self._modules.get(module_id)

    def prerequisites(self, module_id: str) -> list[str]:
        """Resolved prerequisite module ids (the default chain applied)."""
        return self._prerequisites[module_id]

    def authored_lesson(self, topic_id: str) -> str | None:
        """A hand-written lesson at lessons/<topic_id>.md takes priority over AI-generated ones."""
        path = self.directory / "lessons" / f"{topic_id}.md"
        return path.read_text(encoding="utf-8") if path.is_file() else None


class ContentRegistry:
    def __init__(self, tracks: list[LanguageTrack]) -> None:
        self._tracks = {t.id: t for t in tracks}

    @classmethod
    def load(cls, root: Path) -> "ContentRegistry":
        tracks = []
        for directory in sorted(p for p in root.iterdir() if p.is_dir()):
            manifest_file = directory / "language.yaml"
            curriculum_file = directory / "curriculum.yaml"
            if not manifest_file.is_file() or not curriculum_file.is_file():
                continue  # unfinished track folder
            try:
                manifest = LanguageManifest.model_validate(_read_yaml(manifest_file))
                curriculum = Curriculum.model_validate(_read_yaml(curriculum_file))
            except Exception as exc:
                raise ContentError(f"Invalid content in {directory}: {exc}") from exc
            if manifest.id != directory.name:
                raise ContentError(f"{manifest_file}: id '{manifest.id}' must match folder name")
            if manifest.id in RESERVED_TRACK_IDS:
                raise ContentError(
                    f"{manifest_file}: id '{manifest.id}' is reserved for an app page. Pick another id."
                )
            tracks.append(LanguageTrack(manifest=manifest, curriculum=curriculum, directory=directory))
        if not tracks:
            raise ContentError(f"No tracks found in {root}")
        return cls(tracks)

    @property
    def languages(self) -> list[LanguageTrack]:
        return list(self._tracks.values())

    def get(self, language_id: str) -> LanguageTrack | None:
        return self._tracks.get(language_id)

    def equivalents(self, track: LanguageTrack, ref: TopicRef) -> list[tuple[LanguageTrack, TopicRef]]:
        """The same topic in every other language track, for topics in aligned sections (OOP, DSA),
        whose topic ids match across languages. Empty for any other topic and for skill tracks."""
        if not track.is_language or ref.module.category not in ALIGNED_CATEGORIES:
            return []
        others = (other for other in self.languages if other.is_language and other.id != track.id)
        matches = ((other, other.get_topic(ref.topic.id)) for other in others)
        return [(other, match) for other, match in matches if match is not None]


def _read_yaml(path: Path):
    with path.open(encoding="utf-8") as f:
        return yaml.safe_load(f)


@lru_cache
def get_registry() -> ContentRegistry:
    return ContentRegistry.load(get_settings().content_dir)
