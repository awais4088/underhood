import { describe, expect, it } from 'vitest';
import { parseRecordId, routes } from './routes';

describe('routes', () => {
  it('builds sign-in pages with an optional next path', () => {
    expect(routes.login()).toBe('/login');
    expect(routes.login({ next: '/python/topics/gil?tab=quiz' })).toBe(
      '/login?next=%2Fpython%2Ftopics%2Fgil%3Ftab%3Dquiz',
    );
    expect(routes.signup()).toBe('/signup');
    expect(routes.onboarding()).toBe('/onboarding');
    expect(routes.onboarding({ next: '/python' })).toBe('/onboarding?next=%2Fpython');
  });

  it('builds track pages', () => {
    expect(routes.landing()).toBe('/');
    expect(routes.home()).toBe('/home');
    expect(routes.settings()).toBe('/settings');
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
