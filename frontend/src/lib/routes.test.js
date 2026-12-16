import { describe, expect, it } from 'vitest';
import { parseRecordId, routes } from './routes';

describe('routes', () => {
  it('builds track pages', () => {
    expect(routes.dashboard()).toBe('/');
    expect(routes.track('python')).toBe('/python');
    expect(routes.interviewCenter('python')).toBe('/python/interviews');
    expect(routes.progress('python')).toBe('/python/progress');
    expect(routes.interview('python', 7)).toBe('/python/interviews/7');
    expect(routes.assessment('javascript', 3)).toBe('/javascript/assessments/3');
  });

  it('builds topic pages with an optional tab', () => {
    expect(routes.topic('python', 'closures')).toBe('/python/topics/closures');
    expect(routes.topic('python', 'closures', { tab: 'interview' })).toBe(
      '/python/topics/closures?tab=interview',
    );
    expect(routes.topic('python', 'closures', { tab: undefined })).toBe('/python/topics/closures');
  });
});

describe('parseRecordId', () => {
  it('accepts non-negative integers only', () => {
    expect(parseRecordId('12')).toBe(12);
    expect(parseRecordId('0')).toBe(0);
    for (const invalid of ['12a', '-1', '1.5', '', ' 1', undefined, 'abc']) {
      expect(parseRecordId(invalid)).toBeNull();
    }
  });
});
