"""Request and response models for the HTTP API."""

from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, Field, StringConstraints, model_validator

from app.core.limits import (
    MAX_ASSESSMENT_ANSWERS,
    MAX_CHALLENGE_CODE_CHARS,
    MAX_INTERVIEW_ANSWER_CHARS,
    MAX_INTERVIEW_TOPICS,
    MAX_MENTOR_MESSAGE_CHARS,
    MAX_MENTOR_MESSAGES,
    MAX_MENTOR_QUESTION_CHARS,
    MAX_SHORT_ANSWER_CHARS,
)

TrackKindOut = Literal["language", "skill"]
PracticeFormatOut = Literal["function", "query", "review"]

# ---------------------------------------------------------------- shared


class CategoryStatsOut(BaseModel):
    attempts: int
    latest: float | None
    best: float | None
    score: float | None


class ConceptOut(BaseModel):
    topic_id: str
    title: str
    level: str
    summary: str
    subtopics: list[str]
    hands_on: bool  # practice exercises and code-based questions; false for a conceptual topic
    # This topic's practice format (the track's, or the topic's override); null if not hands-on.
    practice_format: PracticeFormatOut | None
    module_id: str
    module_title: str
    index: int
    unlocked: bool
    learned: bool
    assessment_passed: bool
    status: str
    assessment: CategoryStatsOut
    interview: CategoryStatsOut
    coding: CategoryStatsOut
    needs_improvement: list[str]


class TopicLink(BaseModel):
    topic_id: str
    title: str
    module_title: str


class CategoryScoreOut(BaseModel):
    category: str
    weight: float
    effective_weight: float
    score: float | None
    contribution: float
    concepts_evaluated: int
    attempts: int
    # Topics that can be scored in this category; null means every topic. Coding (Practice in
    # skill tracks) only has hands-on topics.
    topics_available: int | None


class EvaluationOut(BaseModel):
    overall: float | None
    provisional: bool
    reasons: list[str]
    method: str
    categories: list[CategoryScoreOut]


# ---------------------------------------------------------------- languages


class EditorOut(BaseModel):
    mode: str
    file_extension: str
    runner: str | None


class PathInfoOut(BaseModel):
    """How the learner sees the track: their personal path, or the full track."""

    kind: Literal["personal", "full"]
    rationale: str | None  # personal: why these topics, addressed to the learner
    topic_count: int
    full_topic_count: int


class LanguageSummaryOut(BaseModel):
    id: str
    kind: TrackKindOut  # "language" (a programming language) or "skill" (DevOps, databases...)
    # What practice looks like, from editor.runner: run a function's tests, run a query against a
    # database (both in the browser), or have the AI review a written task (no runner).
    practice_format: PracticeFormatOut
    name: str
    track_name: str
    tagline: str
    description: str
    color: str
    editor: EditorOut
    module_count: int
    total_topics: int
    learned_topics: int
    completed_topics: int
    progress_percent: float
    learning_status: str
    current_module: str | None
    next_topic: TopicLink | None
    assessment_score: float | None
    pass_threshold: float  # assessment score (percent) that passes a topic
    interview_ready_threshold: float  # interview score (percent) that makes a concept "interview ready"
    evaluation: EvaluationOut
    # How the learner sees the track: their personal path, the full track (internal users, no profile), or
    # null when they get a personal path that isn't built yet (POST /api/languages/{id}/path builds it).
    path: PathInfoOut | None
    # One of the learner's tracks (always true for internal users). Topic and path endpoints of a track
    # that isn't answer 409 track_not_added until it is added (POST /api/auth/me/tracks/{id}).
    enrolled: bool


class ModuleLink(BaseModel):
    id: str
    title: str


class ModuleOut(BaseModel):
    """A curriculum module, or a stage of the learner's personal path (id "stage-1", ...)."""

    id: str
    title: str
    category: str
    description: str
    summary: str | None = None  # a path stage's one-line summary (same as description); null for modules
    unlocked: bool
    prerequisites: list[ModuleLink]  # modules that must be complete before this one unlocks
    completed_topics: int
    topics: list[ConceptOut]


class TopicScoreOut(BaseModel):
    topic_id: str
    score: float


class InterviewSummaryOut(BaseModel):
    id: int
    language_id: str
    topics: list[TopicLink]
    status: str
    score: float | None
    # Each covered topic's own score once completed (docs/SCORING.md, "Interviews"); empty otherwise.
    topic_scores: list[TopicScoreOut]
    readiness: str | None
    questions_asked: int
    max_questions: int
    created_at: datetime
    completed_at: datetime | None


class ReadinessCounts(BaseModel):
    interview_ready: int
    interview_attempted: int
    awaiting_interview: int
    needs_improvement: int


class PathStageOut(BaseModel):
    title: str
    summary: str
    topic_ids: list[str]


class PathOut(PathInfoOut):
    """GET/POST /api/languages/{id}/path. Full kind: no stages, rationale and created_at are null."""

    stages: list[PathStageOut]
    created_at: datetime | None


class LanguageDetailOut(LanguageSummaryOut):
    modules: list[ModuleOut]
    awaiting_interviews: list[TopicLink]
    needs_improvement: list[ConceptOut]
    recent_interviews: list[InterviewSummaryOut]
    readiness: ReadinessCounts


class TopicEquivalentOut(BaseModel):
    """The same topic in another language (aligned OOP and DSA sections only)."""

    language_id: str
    language_name: str
    topic_id: str
    title: str


class TopicDetailOut(BaseModel):
    language_id: str
    track_name: str
    concept: ConceptOut
    module_category: str
    module_description: str
    equivalents: list[TopicEquivalentOut]
    previous_topic: TopicLink | None
    next_topic: TopicLink | None


class LessonOut(BaseModel):
    content: str
    source: Literal["authored", "ai"]


# ---------------------------------------------------------------- assessments


class AssessmentQuestionOut(BaseModel):
    type: str
    kind: str
    prompt: str
    code: str | None = None
    options: list[str] | None = None
    # Only present once the assessment is submitted:
    correct_index: int | None = None
    explanation: str | None = None
    rubric: str | None = None


class AssessmentResultOut(BaseModel):
    index: int
    score: float
    feedback: str | None


class AssessmentOut(BaseModel):
    id: int
    language_id: str
    topic_id: str
    status: str
    questions: list[AssessmentQuestionOut]
    answers: list[Any] | None
    results: list[AssessmentResultOut] | None
    score: float | None
    passed: bool | None
    pass_threshold: float
    created_at: datetime
    completed_at: datetime | None


class AssessmentAttemptSummary(BaseModel):
    id: int
    status: str
    score: float | None
    passed: bool | None
    created_at: datetime


ShortAnswer = Annotated[str, StringConstraints(max_length=MAX_SHORT_ANSWER_CHARS)]


class AssessmentSubmit(BaseModel):
    answers: list[int | ShortAnswer | None] = Field(
        max_length=MAX_ASSESSMENT_ANSWERS,
        description="Option index for multiple choice, text for short answer.",
    )


# ---------------------------------------------------------------- challenges


class ChallengeTest(BaseModel):
    args: list[Any]
    expected: Any


class _ChallengeSpecBase(BaseModel):
    title: str
    description: str
    starter_code: str
    hints: list[str]
    solution_explanation: str | None = None  # hidden until submitted


class FunctionChallengeSpec(_ChallengeSpecBase):
    """Implement `function_name`; the tests call it with JSON args in the browser."""

    format: Literal["function"] = "function"
    function_name: str
    tests: list[ChallengeTest]


class QueryTest(BaseModel):
    name: str
    setup_sql: str  # run after the challenge's setup_sql; may be empty
    check_sql: str  # when not empty, its result is compared instead of the learner's last statement
    expected_columns: list[str]
    expected_rows: list[list[Any]]


class QueryChallengeSpec(_ChallengeSpecBase):
    """Write SQL against a database seeded with `setup_sql`; result rows are compared in the browser."""

    format: Literal["query"]
    setup_sql: str
    ordered: bool  # rows must come in the expected order
    tests: list[QueryTest]
    solution: str | None = None  # hidden until submitted


class ReviewTaskSpec(_ChallengeSpecBase):
    """A hands-on task the AI reviews against a rubric (no runner)."""

    format: Literal["review"]
    answer_syntax: str | None  # editor highlighting hint, e.g. "yaml"; null means the track's mode
    rubric: list[str] | None = None  # hidden until submitted
    reference_answer: str | None = None  # hidden until submitted


ChallengeSpec = Annotated[
    FunctionChallengeSpec | QueryChallengeSpec | ReviewTaskSpec, Field(discriminator="format")
]


class TaskReviewPoint(BaseModel):
    requirement: str
    score: float  # 0-1
    feedback: str | None


class TaskReviewOut(BaseModel):
    points: list[TaskReviewPoint]
    summary: str
    improved_answer: str | None


class ChallengeOut(BaseModel):
    id: int
    language_id: str
    topic_id: str
    status: str
    challenge: ChallengeSpec
    code: str | None
    tests_passed: int | None
    tests_total: int | None
    score: float | None
    review: TaskReviewOut | None  # the AI review of a completed "review" task
    created_at: datetime
    completed_at: datetime | None


class ChallengeSubmit(BaseModel):
    code: str = Field(max_length=MAX_CHALLENGE_CODE_CHARS)
    # The browser's test result, for challenges with tests. Left out for an AI-reviewed task, whose
    # score comes from the review.
    tests_passed: int | None = None
    tests_total: int | None = None


# ---------------------------------------------------------------- interviews


class InterviewStart(BaseModel):
    topic_ids: list[str] = Field(min_length=1, max_length=MAX_INTERVIEW_TOPICS)


class InterviewAnswer(BaseModel):
    # Stripped first, so a whitespace-only answer is rejected (422).
    content: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=MAX_INTERVIEW_ANSWER_CHARS)
    ]


class InterviewTurnOut(BaseModel):
    role: str
    content: str
    created_at: datetime


class InterviewOut(InterviewSummaryOut):
    turns: list[InterviewTurnOut]
    evaluation: dict[str, Any] | None


# ---------------------------------------------------------------- mentor


class MentorMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str

    @model_validator(mode="after")
    def _limit_length(self) -> "MentorMessage":
        """The learner's messages are limited; earlier AI replies (which can be longer)
        are shortened instead, so sending the history back never fails."""
        if self.role == "user":
            if len(self.content) > MAX_MENTOR_QUESTION_CHARS:
                limit = f"{MAX_MENTOR_QUESTION_CHARS:,}"
                raise ValueError(f"Your message is too long. Shorten it to {limit} characters or fewer.")
            return self
        self.content = self.content[:MAX_MENTOR_MESSAGE_CHARS]
        return self


class MentorRequest(BaseModel):
    topic_id: str | None = None
    compare_with: str | None = Field(
        default=None, description="Another language track's id, for an explicit comparison."
    )
    messages: list[MentorMessage] = Field(min_length=1, max_length=MAX_MENTOR_MESSAGES)

    @model_validator(mode="after")
    def _ends_with_learner(self) -> "MentorRequest":
        if self.messages[-1].role != "user":
            raise ValueError("Write a message to the mentor, then send it.")
        return self


class MentorReply(BaseModel):
    content: str


# ---------------------------------------------------------------- health


class HealthOut(BaseModel):
    status: Literal["ok"]
    ai_configured: bool
    ai_model: str
