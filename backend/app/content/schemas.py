"""Shape of the files under content/languages/<language_id>/.

A language is pure content: adding one means adding a folder with
language.yaml and curriculum.yaml. No code changes are needed.
"""

from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


# Categories whose modules must have the same module and topic ids in every language.
ALIGNED_CATEGORIES = frozenset({"oop", "dsa"})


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


class Level(StrEnum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class EditorConfig(Strict):
    mode: str = Field(description="Syntax highlighting id used by the frontend (usually the language id).")
    file_extension: str
    runner: str | None = Field(
        default=None, description="In-browser runner id on the frontend; null if code can't run yet."
    )


class AIContext(Strict):
    """Language-specific context injected into every AI prompt for this language."""

    expertise: str = Field(description="Who the AI is when teaching this language.")
    runtime_context: str = Field(description="Runtime and implementation facts the AI must rely on.")
    conventions: list[str] = Field(default_factory=list, description="Idioms and style to follow.")
    never_confuse: list[str] = Field(
        default_factory=list, description="Concepts from other languages the AI must not mix in."
    )
    code_fence: str = Field(description="Markdown code fence language tag (usually the language id).")


class LanguageManifest(Strict):
    id: str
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
