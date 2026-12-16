import pytest

from app.services.scoring import evaluate_language, recency_weighted

WEIGHTS = {"assessments": 0.35, "interviews": 0.35, "coding": 0.30}


def evaluate(attempts, min_concepts=1):
    return evaluate_language(attempts, WEIGHTS, recent_attempts=5, decay=0.7, min_concepts=min_concepts)


def test_recency_weighted_newest_counts_most():
    # newest first: 100 (w=1), 50 (w=0.7)
    assert recency_weighted([100, 50], 5, 0.7) == pytest.approx((100 + 0.7 * 50) / 1.7)


def test_recency_weighted_only_last_n_attempts():
    assert recency_weighted([80, 80, 0], 2, 0.7) == pytest.approx(80)


def test_recency_weighted_empty_is_none():
    assert recency_weighted([], 5, 0.7) is None


def test_single_lucky_attempt_does_not_hide_weak_ones():
    score = recency_weighted([100, 40, 40, 40], 5, 0.7)
    assert score < 75  # best-of would give 100


def test_no_data_gives_no_overall_score():
    result = evaluate({})
    assert result.overall is None
    assert result.provisional
    assert all(c.score is None for c in result.categories)


def test_missing_categories_are_left_out_not_zero_or_hundred():
    result = evaluate({"assessments": {"t1": [80.0]}})
    assert result.overall == pytest.approx(80.0)  # not 80*0.35 (zero) and not pulled up (hundred)
    assert result.provisional
    assessments = next(c for c in result.categories if c.category == "assessments")
    assert assessments.effective_weight == pytest.approx(1.0)


def test_weights_renormalize_over_categories_with_data():
    result = evaluate({"assessments": {"t1": [100.0]}, "interviews": {"t1": [50.0]}})
    assert result.overall == pytest.approx(75.0)  # 0.35 and 0.35 renormalized to 0.5 each
    assert sum(c.contribution for c in result.categories) == pytest.approx(result.overall)


def test_all_categories_use_configured_weights():
    result = evaluate({"assessments": {"t1": [100.0]}, "interviews": {"t1": [50.0]}, "coding": {"t1": [0.0]}})
    assert result.overall == pytest.approx(0.35 * 100 + 0.35 * 50 + 0.30 * 0)
    assert not result.provisional


def test_category_score_averages_concepts():
    result = evaluate({"coding": {"t1": [100.0], "t2": [50.0]}})
    coding = next(c for c in result.categories if c.category == "coding")
    assert coding.score == pytest.approx(75.0)
    assert coding.concepts_evaluated == 2
    assert coding.attempts == 2


def test_provisional_until_enough_concepts_per_category():
    full = {c: {"t1": [90.0], "t2": [90.0]} for c in WEIGHTS}
    assert evaluate(full, min_concepts=3).provisional
    assert not evaluate(full, min_concepts=2).provisional
