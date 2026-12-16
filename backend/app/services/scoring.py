"""How scores are combined. Documented for users in docs/SCORING.md.

1. Concept score (per category): recency-weighted average of the latest
   `recent_attempts` completed attempts. The newest has weight 1, the next
   `decay`, then `decay**2`... Only completed attempts count. Best-of is not
   used, so one lucky attempt can't hide weak ones, and old results fade.
2. Category score: average of the concept scores of every concept that has at
   least one completed attempt in that category.
3. Overall: weighted average of the category scores that have data, with the
   weights renormalized over those categories. Missing categories count neither
   as 0 nor as 100. The result is "provisional" while any category has no data
   or fewer than `min_concepts` evaluated concepts. With no data at all it is None.
   A category only some topics can have (coding: hands-on topics only) needs at most as many
   concepts as can have it, and one no topic can have is left out instead of marked missing.
"""

from dataclasses import dataclass, field

CATEGORIES = ("assessments", "interviews", "coding")
SCORE_DECIMALS = 1  # stored and displayed scores; comparisons use the unrounded value


def round_score(value: float) -> float:
    return round(value, SCORE_DECIMALS)


def recency_weighted(scores_newest_first: list[float], recent_attempts: int, decay: float) -> float | None:
    recent = scores_newest_first[:recent_attempts]
    if not recent:
        return None
    weights = [decay**i for i in range(len(recent))]
    return sum(w * s for w, s in zip(weights, recent, strict=True)) / sum(weights)


@dataclass
class CategoryResult:
    category: str
    weight: float  # configured weight
    score: float | None = None
    concepts_evaluated: int = 0
    attempts: int = 0
    topics_available: int | None = None  # topics that can be scored in this category (None: all)
    effective_weight: float = 0.0  # weight after renormalizing over categories with data
    contribution: float = 0.0  # points this category adds to the overall score


@dataclass
class LanguageEvaluation:
    overall: float | None
    provisional: bool
    reasons: list[str] = field(default_factory=list)
    categories: list[CategoryResult] = field(default_factory=list)


def evaluate_language(
    attempts: dict[str, dict[str, list[float]]],
    weights: dict[str, float],
    *,
    recent_attempts: int,
    decay: float,
    min_concepts: int,
    available: dict[str, int] | None = None,
) -> LanguageEvaluation:
    """attempts: category -> topic_id -> completed attempt scores (0-100), newest first.
    available: category -> how many topics can be scored in it, for categories not every topic has."""
    available = available or {}
    results: list[CategoryResult] = []
    for category in CATEGORIES:
        per_topic = attempts.get(category, {})
        concept_scores = [
            s
            for s in (recency_weighted(v, recent_attempts, decay) for v in per_topic.values())
            if s is not None
        ]
        results.append(
            CategoryResult(
                category=category,
                weight=weights[category],
                score=sum(concept_scores) / len(concept_scores) if concept_scores else None,
                concepts_evaluated=len(concept_scores),
                attempts=sum(len(v) for v in per_topic.values()),
                topics_available=available.get(category),
            )
        )

    with_data = [r for r in results if r.score is not None]
    total_weight = sum(r.weight for r in with_data)
    overall = None
    if with_data and total_weight > 0:
        for r in with_data:
            r.effective_weight = r.weight / total_weight
            r.contribution = r.effective_weight * r.score
        overall = sum(r.contribution for r in with_data)

    reasons = []
    for r in results:
        needed = min_concepts if r.topics_available is None else min(min_concepts, r.topics_available)
        if needed == 0:
            continue  # no topic can be scored in this category, so it is never missing
        if r.score is None:
            reasons.append(f"No completed {r.category} yet.")
        elif r.concepts_evaluated < needed:
            reasons.append(
                f"Only {r.concepts_evaluated} concept(s) evaluated in {r.category} (need {needed})."
            )

    return LanguageEvaluation(overall=overall, provisional=bool(reasons), reasons=reasons, categories=results)
