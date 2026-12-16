import { describe, expect, it } from 'vitest';
import { CATEGORY_LABELS } from './constants';
import {
  describeCategoryWeights,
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
      "You're strongest in quizzes (91%). Interviews (58%) are pulling your score down. Try a coding challenge to add your coding score.",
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
