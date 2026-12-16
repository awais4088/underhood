import { describe, expect, it } from 'vitest';
import { CATEGORY_LABELS } from './constants';
import {
  categoryLabels,
  describeCategoryWeights,
  evaluatedTopicsText,
  earlyEstimateDetails,
  needsWorkReasons,
  summarizeEvaluation,
  topicDisplayStatus,
} from './utils';

const category = (id, score, { weight = 0.35, topics = 1 } = {}) => ({
  category: id,
  weight,
  score,
  concepts_evaluated: score === null ? 0 : topics,
});

describe('summarizeEvaluation', () => {
  it('is null without a score', () => {
    expect(summarizeEvaluation({ overall: null, categories: [] }, CATEGORY_LABELS)).toBeNull();
  });

  it('names the strongest and weakest category and what to add next', () => {
    const evaluation = {
      overall: 75,
      categories: [category('assessments', 91), category('interviews', 58), category('coding', null)],
    };
    expect(summarizeEvaluation(evaluation, CATEGORY_LABELS)).toBe(
      "You're strongest in quizzes (91%). Interviews (58%) are pulling your score down. Try a coding exercise on a hands-on topic to add your coding score.",
    );
  });

  it('handles a single category', () => {
    const evaluation = {
      overall: 95,
      categories: [category('assessments', 95), category('interviews', null), category('coding', null)],
    };
    expect(summarizeEvaluation(evaluation, CATEGORY_LABELS)).toBe(
      'So far only quizzes (95%) count. Take an interview on a completed topic to add your interview score.',
    );
  });

  it('says when scores are close', () => {
    const evaluation = { overall: 85, categories: [category('assessments', 88), category('coding', 82)] };
    expect(summarizeEvaluation(evaluation, CATEGORY_LABELS)).toBe('Your scores are even across categories.');
  });
});

describe('evaluation helpers', () => {
  it('lists the score weights in words', () => {
    const categories = [
      category('assessments', null),
      category('interviews', null),
      category('coding', null, { weight: 0.3 }),
    ];
    expect(describeCategoryWeights(categories, CATEGORY_LABELS)).toBe(
      'quizzes (35%), interviews (35%) and coding (30%)',
    );
  });

  it('explains an early estimate per category', () => {
    const categories = [category('assessments', 90, { topics: 2 }), category('coding', null)];
    expect(earlyEstimateDetails({ categories }, CATEGORY_LABELS)).toEqual([
      'Quizzes: 2 topics so far',
      'Coding: nothing yet',
    ]);
  });

  it('names the coding category "Practice" in skill tracks', () => {
    expect(categoryLabels('language').coding).toBe('Coding');
    expect(categoryLabels('skill').coding).toBe('Practice');
    expect(categoryLabels('something-new')).toBe(CATEGORY_LABELS);
    const evaluation = {
      overall: 80,
      categories: [category('assessments', 80), category('coding', null, { weight: 0.3 })],
    };
    expect(summarizeEvaluation(evaluation, categoryLabels('skill'))).toBe(
      'So far only quizzes (80%) count. Try a practice exercise on a hands-on topic to add your practice score.',
    );
  });

  it('counts practice against hands-on topics only', () => {
    expect(evaluatedTopicsText({ concepts_evaluated: 2, topics_available: null })).toBe('2 topics');
    expect(evaluatedTopicsText({ concepts_evaluated: 1, topics_available: 40 })).toBe(
      '1 of 40 hands-on topics',
    );
    const categories = [
      category('assessments', 90, { topics: 1 }),
      { ...category('coding', 70), topics_available: 12 },
      { ...category('interviews', null), topics_available: 0 },
    ];
    expect(earlyEstimateDetails({ categories }, CATEGORY_LABELS)).toEqual([
      'Quizzes: 1 topic so far',
      'Coding: 1 of 12 hands-on topics so far',
    ]);
  });

  it('shows a locked topic as locked only while nothing was done on it', () => {
    expect(topicDisplayStatus({ unlocked: false, status: 'not_started' })).toBe('locked');
    expect(topicDisplayStatus({ unlocked: false, status: 'learned' })).toBe('learned');
    expect(topicDisplayStatus({ unlocked: true, status: 'not_started' })).toBe('not_started');
  });
});

describe('needsWorkReasons', () => {
  it('uses the UI terms, keeping unknown reasons', () => {
    expect(needsWorkReasons({ needs_improvement: ['Assessment not passed yet', 'Something new'] })).toEqual([
      'Quiz not passed yet',
      'Something new',
    ]);
  });
});
