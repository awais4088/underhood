"""Shape of the files under content/languages/<track_id>/.

A track is pure content: adding one means adding a folder with language.yaml and
curriculum.yaml. No code changes are needed. A track is either a programming language
(`kind: language`) or a non-language skill such as DevOps or databases (`kind: skill`);
the folder name and the API paths say "languages" for both.
"""

from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


# Categories whose modules must have the same module and topic ids in every language track.
# Skill tracks are not aligned with anything.
ALIGNED_CATEGORIES = frozenset({"oop", "dsa"})

type TrackKind = Literal["language", "skill"]
LANGUAGE_KIND: TrackKind = "language"


class ModuleCategory(StrEnum):
    foundations = "foundations"
    language_core = "language-core"
    oop = "oop"  # aligned across languages: same module and topic ids everywhere
    dsa = "dsa"  # aligned across languages: same module and topic ids everywhere
    internals = "internals"
    advanced = "advanced"
    async_concurrency = "async-concurrency"
    ecosystem = "ecosystem"
    frameworks = "frameworks"
    production = "production"
    interview_prep = "interview-prep"
    # Skill tracks (kind: skill) may use any category; these exist for them.
    networking = "networking"
    version_control = "version-control"
    containers = "containers"
    ci_cd = "ci-cd"
    cloud = "cloud"
    sql = "sql"
    data_modeling = "data-modeling"
    nosql = "nosql"
    caching = "caching"
    scaling = "scaling"
    system_design = "system-design"


# Every language track must use each of these categories (tests/test_content.py).
LANGUAGE_CATEGORIES = frozenset(
    {
        ModuleCategory.foundations,
        ModuleCategory.language_core,
        ModuleCategory.oop,
        ModuleCategory.dsa,
        ModuleCategory.internals,
        ModuleCategory.advanced,
        ModuleCategory.async_concurrency,
        ModuleCategory.ecosystem,
        ModuleCategory.frameworks,
        ModuleCategory.production,
        ModuleCategory.interview_prep,
    }
)


class Level(StrEnum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class PracticeFormat(StrEnum):
    """What a track's practice exercises look like. Derived from `editor.runner`
    (LanguageTrack.practice_format); stored on every generated challenge as `format`."""

    function = "function"  # implement a function; tests call it with JSON args (in the browser)
    query = "query"  # write a database query; tests compare result rows (in the browser)
    review = "review"  # hands-on task with no runner; the AI grades the answer against a rubric


# Runner ids (editor.runner) whose practice is a database query rather than a function. This is
# a runtime contract with the frontend runner registry (frontend/src/runtimes/registry.js), not
# knowledge about a track, and the only place backend code names a runner.
QUERY_RUNNERS = frozenset({"sql"})


class EditorConfig(Strict):
    mode: str = Field(
        description="Syntax highlighting id used by the frontend (usually the track's main syntax)."
    )
    file_extension: str
    runner: str | None = Field(
        default=None,
        description=(
            "In-browser runner id on the frontend. null means practice tasks are reviewed by the AI "
            "instead of run."
        ),
    )


class AIContext(Strict):
    """Track-specific context injected into every AI prompt for this track."""

    expertise: str = Field(description="Who the AI is when teaching this track.")
    runtime_context: str = Field(description="Runtime and implementation facts the AI must rely on.")
    conventions: list[str] = Field(default_factory=list, description="Idioms and style to follow.")
    never_confuse: list[str] = Field(
        default_factory=list, description="Concepts from other languages or tools the AI must not mix in."
    )
    code_fence: str = Field(
        description="Default Markdown code fence tag for examples (e.g. the language id)."
    )


class LanguageManifest(Strict):
    id: str
    kind: TrackKind = Field(
        default=LANGUAGE_KIND,
        description="'language' for a programming language, 'skill' for a non-language track (DevOps...).",
    )
    name: str
    track_name: str
    tagline: str
    description: str
    color: str = Field(description="Accent color for the track, as a hex value.")
    editor: EditorConfig
    ai: AIContext


class Topic(Strict):
    id: str
    title: str
    level: Level
    summary: str
    subtopics: list[str] = Field(min_length=1)
    hands_on: bool = Field(
        default=False,
        description=(
            "True when the topic is about writing or reading code, commands or configuration: it gets "
            "practice exercises and code-based questions. False for a conceptual topic, taught and "
            "tested with plain-language explanations."
        ),
    )
    practice: PracticeFormat | None = Field(
        default=None,
        description=(
            "Overrides the track's practice format (from editor.runner) for this hands-on topic. Use "
            "'review' for a topic the track's runner can't check, e.g. a cache or proxy configuration "
            "topic in a track whose runner executes SQL."
        ),
    )


class Module(Strict):
    id: str
    title: str
    category: ModuleCategory
    description: str
    prerequisites: list[str] | None = Field(
        default=None,
        description=(
            "Ids of earlier modules that must be complete before this one unlocks. "
            "Absent means the previous module in the file; [] means open from the start."
        ),
    )
    topics: list[Topic] = Field(min_length=1)


class Curriculum(Strict):
    modules: list[Module] = Field(min_length=1)
