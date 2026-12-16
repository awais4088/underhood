import { describe, expect, it } from 'vitest';
import { MAX_MESSAGE_LENGTH } from './constants';
import {
  comparisonTargets,
  effectiveComparison,
  isTypingTarget,
  MAX_QUOTE_LENGTH,
  quoteIntoDraft,
  restoreDraft,
} from './utils';

describe('quoteIntoDraft', () => {
  it('quotes every line and leaves room for the question', () => {
    expect(quoteIntoDraft('', 'line one\n\nline two')).toBe('> line one\n>\n> line two\n\n');
  });

  it('appends the quote after an existing draft', () => {
    expect(quoteIntoDraft('My question ', 'x')).toBe('My question\n\n> x\n\n');
  });

  it('ignores an empty selection', () => {
    expect(quoteIntoDraft('draft', '   ')).toBe('draft');
  });

  it('shortens long selections and never exceeds the message limit', () => {
    const quoted = quoteIntoDraft('', 'a'.repeat(MAX_QUOTE_LENGTH + 100));
    expect(quoted).toContain('…');
    expect(quoted.length).toBeLessThan(MAX_QUOTE_LENGTH + 10);
    expect(quoteIntoDraft('b'.repeat(MAX_MESSAGE_LENGTH), 'quote').length).toBe(MAX_MESSAGE_LENGTH);
  });
});

describe('restoreDraft', () => {
  it('puts the failed message before anything typed since', () => {
    expect(restoreDraft('failed', '')).toBe('failed');
    expect(restoreDraft('failed', 'new')).toBe('failed\n\nnew');
  });
});

describe('isTypingTarget', () => {
  it('detects text fields', () => {
    expect(isTypingTarget(document.createElement('textarea'))).toBe(true);
    expect(isTypingTarget(document.createElement('input'))).toBe(true);
    expect(isTypingTarget(document.createElement('button'))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe('comparisonTargets', () => {
  const tracks = [
    { id: 'a', kind: 'language' },
    { id: 'b', kind: 'language' },
    { id: 's', kind: 'skill' },
  ];

  it('offers only other language tracks, and only from a language track', () => {
    expect(comparisonTargets(tracks[0], tracks).map((track) => track.id)).toEqual(['b']);
    expect(comparisonTargets(tracks[2], tracks)).toEqual([]);
    expect(comparisonTargets(tracks[0], undefined)).toEqual([]);
  });

  it('drops a comparison that is no longer possible', () => {
    expect(effectiveComparison(tracks[0], tracks, 'b')).toBe('b');
    expect(effectiveComparison(tracks[2], tracks, 'b')).toBeNull();
    expect(effectiveComparison(tracks[0], tracks, 's')).toBeNull();
  });
});
