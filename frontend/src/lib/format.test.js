import { describe, expect, it } from 'vitest';
import { DEFAULT_GOOD_SCORE, formatPercent, formatScoreAgainst, scoreTone } from './format';

describe('scoreTone', () => {
  it('is neutral without a score', () => {
    expect(scoreTone(null)).toBe('neutral');
    expect(scoreTone(undefined)).toBe('neutral');
  });

  it('uses the default good score when no threshold is given', () => {
    expect(scoreTone(DEFAULT_GOOD_SCORE)).toBe('success');
    expect(scoreTone(DEFAULT_GOOD_SCORE - 1)).toBe('caution');
    expect(scoreTone(DEFAULT_GOOD_SCORE - 20)).toBe('caution');
    expect(scoreTone(DEFAULT_GOOD_SCORE - 21)).toBe('attention');
  });

  it('never shows a score below the pass mark as a success', () => {
    expect(scoreTone(85, 90)).toBe('caution');
    expect(scoreTone(90, 90)).toBe('success');
    expect(scoreTone(69, 90)).toBe('attention');
  });

  it('treats 0 as a real score', () => {
    expect(scoreTone(0)).toBe('attention');
  });
});

describe('formatPercent', () => {
  it('rounds and shows a dash without a value', () => {
    expect(formatPercent(89.6)).toBe('90%');
    expect(formatPercent(null)).toBe('—');
  });
});

describe('formatScoreAgainst', () => {
  it('keeps one decimal just below the pass mark, so a fail never reads as the mark', () => {
    expect(formatScoreAgainst(89.96, 90)).toBe('89.9%');
    expect(formatScoreAgainst(89.5, 90)).toBe('89.5%');
  });

  it('rounds normally elsewhere', () => {
    expect(formatScoreAgainst(90, 90)).toBe('90%');
    expect(formatScoreAgainst(89.4, 90)).toBe('89%');
    expect(formatScoreAgainst(72.6, 90)).toBe('73%');
    expect(formatScoreAgainst(72.6)).toBe('73%');
    expect(formatScoreAgainst(null, 90)).toBe('—');
  });
});
