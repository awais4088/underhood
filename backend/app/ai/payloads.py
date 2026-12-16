"""Validation of everything the AI returns, before any of it is stored.

AI replies are untrusted: a field can be missing, null, a list instead of a string,
or a number written as "85/100". Each reply is checked against a small Pydantic
model here. Harmless variations are coerced (a list of lines becomes one string),
anything else raises AIBadReplyError so the user gets a 502 and can retry, instead of a
broken record that fails on every later read.
"""

import re
from collections.abc import Collection, Iterable
from typing import Annotated, Any, Literal

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    Field,
    TypeAdapter,
    ValidationError,
    model_validator,
)

from app.ai.client import AIBadReplyError
from app.ai.style import humanize

MIN_OPTIONS = 2
MAX_SCORE = 100.0
MAX_GRADE = 1.0
DEFAULT_QUESTION_KIND = "concept"


# ---------------------------------------------------------------- coercing field types


def _to_text(value: Any) -> str:
    """Text fields accept a string, a number, null (empty) or a list of lines."""
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    if isinstance(value, int | float) and not isinstance(value, bool):
        return str(value)
    if isinstance(value, list) and all(isinstance(v, str | int | float) for v in value):
        return "\n".join(str(v) for v in value)
    raise ValueError("expected text")


def _to_text_list(value: Any) -> list[str]:
    """List fields accept a list of texts, a single text, or null (empty)."""
    if value is None:
        return []
    items = value if isinstance(value, list) else [value]
    return [text for text in (_to_text(v).strip() for v in items) if text]


def _none_to_empty_list(value: Any) -> Any:
    return [] if value is None else value


def _required(text: str) -> str:
    if not text.strip():
        raise ValueError("must not be empty")
    return text


def _clamp(upper: float):
    return lambda value: min(upper, max(0.0, value))


Text = Annotated[str, BeforeValidator(_to_text)]
RequiredText = Annotated[str, BeforeValidator(_to_text), AfterValidator(_required)]
# Placeholders some models write instead of a JSON null ("code": "null"): treated as no value.
_EMPTY_PLACEHOLDERS = frozenset({"null", "none", "n/a", "na", "nil", "undefined", "-", "no code"})


def _optional_text(value: Any) -> str | None:
    text = _to_text(value).strip()
    return None if not text or text.lower() in _EMPTY_PLACEHOLDERS else text


OptionalText = Annotated[str | None, BeforeValidator(_optional_text)]
TextList = Annotated[list[str], BeforeValidator(_to_text_list)]
# Prose the learner reads (explanations, feedback, summaries): dash punctuation is cleaned up (ai/style.py).
# Code, commands, options and expected outputs use the plain types above and are never changed.
Prose = Annotated[str, BeforeValidator(_to_text), AfterValidator(humanize)]
RequiredProse = Annotated[str, BeforeValidator(_to_text), AfterValidator(_required), AfterValidator(humanize)]
ProseList = Annotated[
    list[str], BeforeValidator(_to_text_list), AfterValidator(lambda v: [humanize(t) for t in v])
]
type NullableList[T] = Annotated[list[T], BeforeValidator(_none_to_empty_list)]
Percent = Annotated[float, AfterValidator(_clamp(MAX_SCORE))]  # "85" is accepted, "85/100" is not
Grade = Annotated[float, AfterValidator(_clamp(MAX_GRADE))]


class Payload(BaseModel):
    """Base for AI replies: unknown extra keys are ignored."""


def _validate[M: BaseModel](model: type[M], data: Any, what: str) -> M:
    try:
        return model.model_validate(data)
    except ValidationError as exc:
        raise AIBadReplyError(f"The AI returned an unusable {what}: {exc}") from exc


def require_text(reply: str, what: str) -> str:
    """A plain-text reply (lesson, interviewer question, mentor answer) must not be empty."""
    text = reply.strip()
    if not text:
        raise AIBadReplyError(f"The AI returned an empty {what}.")
    return humanize(text)


# ---------------------------------------------------------------- assessments


class _Question(Payload):
    kind: Text = DEFAULT_QUESTION_KIND  # replaced by the default when not a known kind
    prompt: RequiredProse
    code: OptionalText = None
    explanation: Prose = ""


class MultipleChoiceQuestion(_Question):
    type: Literal["multiple_choice"]
    options: list[Text] = Field(min_length=MIN_OPTIONS)
    correct_index: int

    @model_validator(mode="after")
    def _correct_option_exists(self) -> "MultipleChoiceQuestion":
        if not 0 <= self.correct_index < len(self.options):
            raise ValueError("correct_index is out of range")
        return self


class ShortAnswerQuestion(_Question):
    type: Literal["short_answer"]
    rubric: RequiredText


_QUESTION = TypeAdapter(Annotated[MultipleChoiceQuestion | ShortAnswerQuestion, Field(discriminator="type")])


class _AssessmentReply(Payload):
    questions: list[Any]


def parse_questions(data: dict[str, Any], kinds: Collection[str]) -> list[dict[str, Any]]:
    """The well-formed questions of a generated assessment. Malformed questions are
    dropped (the caller checks enough are left); a missing question list is an error."""
    reply = _validate(_AssessmentReply, data, "assessment")
    questions = []
    for raw in reply.questions:
        try:
            question = _QUESTION.validate_python(raw)
        except ValidationError:
            continue
        if question.kind not in kinds:
            question.kind = DEFAULT_QUESTION_KIND
        questions.append(question.model_dump())
    return questions


class GradeItem(Payload):
    index: int
    score: Grade
    feedback: Prose = ""


class _GradingReply(Payload):
    grades: list[GradeItem]


def parse_grades(data: dict[str, Any], expected_indices: Iterable[int]) -> dict[int, GradeItem]:
    """Grades by question index. Every expected answer must be graded."""
    grades = {g.index: g for g in _validate(_GradingReply, data, "grading").grades}
    if missing := set(expected_indices) - grades.keys():
        raise AIBadReplyError(f"The AI did not grade every answer (missing {sorted(missing)}).")
    return grades


# ---------------------------------------------------------------- coding challenges


class ChallengeTestCase(Payload):
    args: list[Any]
    expected: Any  # required; null is a valid expected value


class ChallengeReply(Payload):
    title: Text = ""
    description: Prose = ""
    function_name: RequiredText
    starter_code: RequiredText
    tests: list[ChallengeTestCase] = Field(min_length=1)
    hints: ProseList = []
    solution_explanation: Prose = ""


def parse_challenge(data: dict[str, Any]) -> ChallengeReply:
    return _validate(ChallengeReply, data, "coding challenge")


# ---------------------------------------------------------------- query challenges

MAX_QUERY_TESTS = 8
MAX_RUBRIC_POINTS = 8
SYNTAX_HINT = re.compile(r"[a-z0-9+#-]{1,32}")


def _to_bool(value: Any) -> bool:
    """true/false, or the strings "true"/"false" (models sometimes quote booleans)."""
    if isinstance(value, bool):
        return value
    if isinstance(value, str) and value.strip().lower() in {"true", "false"}:
        return value.strip().lower() == "true"
    if value is None:
        return False
    raise ValueError("expected a boolean")


Flag = Annotated[bool, BeforeValidator(_to_bool)]


class QueryTestCase(Payload):
    name: Text = ""
    setup_sql: Text = ""
    check_sql: Text = ""
    expected_columns: TextList = []
    expected_rows: list[Any]

    @model_validator(mode="after")
    def _rows_are_arrays(self) -> "QueryTestCase":
        """Rows may come as objects keyed by column: they become arrays in column order. Every
        row must have one value per expected column."""
        rows = []
        for row in self.expected_rows:
            if isinstance(row, dict):
                if not self.expected_columns:
                    self.expected_columns = list(row.keys())
                row = [row.get(column) for column in self.expected_columns]
            if not isinstance(row, list):
                raise ValueError("a row must be an array of values")
            if self.expected_columns and len(row) != len(self.expected_columns):
                raise ValueError("a row has the wrong number of values")
            rows.append(row)
        self.expected_rows = rows
        return self


class QueryChallengeReply(Payload):
    title: Text = ""
    description: RequiredProse
    setup_sql: RequiredText
    starter_query: Text = ""
    ordered: Flag = False
    tests: list[QueryTestCase] = Field(min_length=1)
    hints: ProseList = []
    solution: RequiredText
    solution_explanation: Prose = ""


def parse_query_challenge(data: dict[str, Any]) -> QueryChallengeReply:
    reply = _validate(QueryChallengeReply, data, "query challenge")
    reply.tests = reply.tests[:MAX_QUERY_TESTS]
    return reply


# ---------------------------------------------------------------- AI-reviewed tasks


def _rubric_text(value: Any) -> Any:
    """A rubric point is a string, or an object with the text under a usual key."""
    if isinstance(value, dict):
        for key in ("requirement", "criterion", "point", "description", "text"):
            if key in value:
                return value[key]
    return value


def _syntax_hint(value: Any) -> str:
    """Syntax highlighting hint for the editor; anything unexpected becomes empty (the track default)."""
    text = _to_text(value).strip().lower()
    return text if SYNTAX_HINT.fullmatch(text) else ""


RubricList = Annotated[
    list[str], BeforeValidator(lambda v: _to_text_list([_rubric_text(p) for p in v or []]))
]


class ReviewTaskReply(Payload):
    title: Text = ""
    description: RequiredProse
    answer_syntax: Annotated[str, BeforeValidator(_syntax_hint)] = ""
    starter: Text = ""
    rubric: RubricList = Field(min_length=1)
    hints: ProseList = []
    reference_answer: RequiredText


def parse_review_task(data: dict[str, Any]) -> ReviewTaskReply:
    reply = _validate(ReviewTaskReply, data, "practice task")
    reply.rubric = reply.rubric[:MAX_RUBRIC_POINTS]
    return reply


class TaskReviewReply(Payload):
    grades: list[GradeItem]
    summary: Prose = ""
    improved_answer: Text = ""


def parse_task_review(data: dict[str, Any], rubric_size: int) -> TaskReviewReply:
    """Every rubric point must be scored: a missing score is an error, never a silent 0, so the
    attempt stays in progress and the answer can be submitted again."""
    reply = _validate(TaskReviewReply, data, "review")
    by_index = {g.index: g for g in reply.grades if 0 <= g.index < rubric_size}
    if missing := set(range(rubric_size)) - by_index.keys():
        raise AIBadReplyError(f"The AI did not score every requirement (missing {sorted(missing)}).")
    reply.grades = [by_index[i] for i in range(rubric_size)]
    return reply


# ---------------------------------------------------------------- interview evaluation


class TopicScore(Payload):
    topic_id: str
    score: Percent


class QuestionIssue(Payload):
    question: Text = ""
    issue: Prose = ""


class IdealAnswer(Payload):
    question: Text = ""
    answer: Prose = ""


class EvaluationReply(Payload):
    competencies: dict[str, Percent]
    topic_scores: NullableList[TopicScore] = []
    summary: Prose = ""
    strengths: ProseList = []
    weaknesses: ProseList = []
    incorrect_or_incomplete: NullableList[QuestionIssue] = []
    ideal_answers: NullableList[IdealAnswer] = []
    recommendations: ProseList = []


def parse_evaluation(
    data: dict[str, Any], competencies: Collection[str], topic_ids: Collection[str]
) -> EvaluationReply:
    """The evaluator must score every competency, and every topic when there are several.

    A missing score is an error rather than a silent 0, so the interview stays in
    progress and the evaluation can be retried.
    """
    reply = _validate(EvaluationReply, data, "interview evaluation")
    if missing := set(competencies) - reply.competencies.keys():
        raise AIBadReplyError(f"The AI evaluation is missing competency scores: {sorted(missing)}.")
    reply.competencies = {key: reply.competencies[key] for key in competencies}

    latest_per_topic = {s.topic_id: s for s in reply.topic_scores if s.topic_id in topic_ids}
    reply.topic_scores = list(latest_per_topic.values())
    if len(topic_ids) > 1 and (missing := set(topic_ids) - latest_per_topic.keys()):
        raise AIBadReplyError(f"The AI evaluation is missing scores for: {sorted(missing)}.")
    return reply


# ---------------------------------------------------------------- chat onboarding

MAX_FOLLOW_UP_CHARS = 300
MAX_SUMMARY_CHARS = 300
MAX_REQUESTED_SUBJECT_CHARS = 60


class InterpretationReply(Payload):
    """The AI's reading of the onboarding chat. Enum values stay raw text here: the service maps them to
    the closest profile id (app.core.learner.closest_*), so an unknown value never rejects the reply."""

    status: Text = ""
    question: OptionalText = None
    experience: Text = ""
    goal: Text = ""
    focus: Text = ""
    tracks: TextList = []
    requested_unavailable: TextList = []
    summary: Prose = ""

    @property
    def asks(self) -> bool:
        """It asks a follow-up (with an actual question)."""
        return self.status.strip().lower().replace("-", "_") == "needs_more" and bool(self.question)


def parse_interpretation(data: dict[str, Any]) -> InterpretationReply:
    reply = _validate(InterpretationReply, data, "onboarding reply")
    if reply.question:
        reply.question = humanize(reply.question)[:MAX_FOLLOW_UP_CHARS].strip()
    reply.summary = reply.summary.strip()[:MAX_SUMMARY_CHARS]
    reply.requested_unavailable = [s[:MAX_REQUESTED_SUBJECT_CHARS] for s in reply.requested_unavailable]
    return reply


# ---------------------------------------------------------------- learning paths


class PathStageReply(Payload):
    title: Prose = ""
    summary: Prose = ""
    topic_ids: TextList = []


class PathReply(Payload):
    stages: list[PathStageReply] = Field(min_length=1)
    rationale: Prose = ""


def parse_path(data: dict[str, Any]) -> PathReply:
    """Only the shape is checked here; the pick itself (known ids, size, order) is validated by the paths
    service against the track."""
    return _validate(PathReply, data, "learning path")
