import { describe, expect, it } from 'vitest';
import { DEFAULT_GOOD_SCORE, formatPercent, scoreTone } from './format';

describe('scoreTone', () => {
  it('is neutral without a score', () => {
    expect(scoreTone(null)).toBe('neutral');
    expect(scoreTone(undefined)).toBe('neutral');
  });

  it('uses the default good score when no threshold is given', () => {
    expect(scoreTone(DEFAULT_GOOD_SCORE)).toBe('success');
    expect(scoreTone(DEFAULT_GOOD_SCORE - 1)).toBe('warning');
    expect(scoreTone(DEFAULT_GOOD_SCORE - 20)).toBe('warning');
    expect(scoreTone(DEFAULT_GOOD_SCORE - 21)).toBe('danger');
  });

  it('never shows a score below the pass mark as a success', () => {
    expect(scoreTone(85, 90)).toBe('warning');
    expect(scoreTone(90, 90)).toBe('success');
    expect(scoreTone(69, 90)).toBe('danger');
  });

  it('treats 0 as a real score', () => {
    expect(scoreTone(0)).toBe('danger');
  });
});

describe('formatPercent', () => {
  it('rounds and shows a dash without a value', () => {
    expect(formatPercent(89.6)).toBe('90%');
    expect(formatPercent(null)).toBe('—');
  });
});
