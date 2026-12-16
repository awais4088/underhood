import { describe, expect, it } from 'vitest';
import { questionsForReview } from './utils';

describe('questionsForReview', () => {
  it('puts missed questions first and keeps their original numbers', () => {
    const assessment = {
      questions: ['q0', 'q1', 'q2'],
      answers: [1, 'text', 2],
      results: [{ score: 1 }, { score: 0.5 }, { score: 0 }],
    };
    const { missed, correct } = questionsForReview(assessment);
    expect(missed.map((item) => item.index)).toEqual([1, 2]);
    expect(correct.map((item) => [item.index, item.answer])).toEqual([[0, 1]]);
  });
});
