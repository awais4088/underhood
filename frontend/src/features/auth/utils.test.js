import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTH_MODE } from './constants';
import {
  afterAuthPath,
  afterOnboardingPath,
  canConfirmDeletion,
  canSubmitSignup,
  createLastPathSaver,
  initials,
  isAppPath,
  isTrackPath,
  needsOnboarding,
  passwordStrength,
  safeNextPath,
  validateLogin,
  validateSignup,
} from './utils';

describe('safeNextPath', () => {
  it('keeps app paths with their query and hash', () => {
    expect(safeNextPath('/python/topics/gil?tab=quiz')).toBe('/python/topics/gil?tab=quiz');
    expect(safeNextPath('/home')).toBe('/home');
    expect(safeNextPath('/settings#account')).toBe('/settings#account');
  });

  it('rejects other sites and odd input', () => {
    for (const value of [
      '//evil.com',
      '//evil.com/home',
      'https://evil.com/home',
      'http:/evil.com',
      'javascript:alert(1)',
      '/\\evil.com',
      '\\\\evil.com',
      'home',
      '',
      null,
      undefined,
      42,
      '/home\nx',
      `/${'a'.repeat(300)}`,
    ]) {
      expect(safeNextPath(value), String(value)).toBeNull();
    }
  });

  it('never returns to the landing, sign-in, onboarding or legal pages', () => {
    for (const value of [
      '/',
      '/login',
      '/login?next=/home',
      '/signup',
      '/signup/',
      '/onboarding',
      '/terms',
      '/privacy',
    ]) {
      expect(safeNextPath(value), value).toBeNull();
    }
  });

  it('normalizes dot segments without leaving the site', () => {
    expect(safeNextPath('/python/../home')).toBe('/home');
    expect(safeNextPath('/../../login')).toBeNull();
  });
});

describe('isAppPath and isTrackPath', () => {
  it('tells app pages and track pages apart', () => {
    expect(isAppPath('/python/progress')).toBe(true);
    expect(isAppPath('/login')).toBe(false);
    expect(isTrackPath('/python/topics/gil')).toBe(true);
    expect(isTrackPath('/home')).toBe(false);
    expect(isTrackPath('/settings')).toBe(false);
    expect(isTrackPath('/')).toBe(false);
  });
});

describe('afterAuthPath', () => {
  const user = { id: 1, onboarded: true, last_path: '/python/topics/gil' };

  it('sends a new account to onboarding, then Home, whatever next says', () => {
    const newUser = { id: 2, onboarded: false, last_path: null };
    expect(afterAuthPath({ mode: AUTH_MODE.SIGNUP, next: '/python', user: newUser })).toBe('/onboarding');
    expect(afterAuthPath({ mode: AUTH_MODE.SIGNUP, next: '/python', user })).toBe('/home');
  });

  it('prefers next, then the server last_path, then this browser, then Home', () => {
    const login = (overrides) => afterAuthPath({ mode: AUTH_MODE.LOGIN, user, ...overrides });
    expect(login({ next: '/javascript/progress' })).toBe('/javascript/progress');
    expect(login({ next: '//evil.com' })).toBe('/python/topics/gil');
    expect(login({ next: '/login' })).toBe('/python/topics/gil');
    expect(login({ user: { ...user, last_path: null }, localLastPath: '/databases' })).toBe('/databases');
    expect(login({ user: { ...user, last_path: null } })).toBe('/home');
  });

  it('goes through onboarding first when the profile is missing, keeping the target', () => {
    const notOnboarded = { ...user, onboarded: false };
    expect(afterAuthPath({ mode: AUTH_MODE.LOGIN, user: notOnboarded, next: '/python?tab=x' })).toBe(
      '/onboarding?next=%2Fpython%3Ftab%3Dx',
    );
    expect(afterAuthPath({ mode: AUTH_MODE.LOGIN, user: { ...notOnboarded, last_path: null } })).toBe(
      '/onboarding',
    );
  });
});

describe('onboarding guard helpers', () => {
  it('only asks users the server marks as not onboarded', () => {
    expect(needsOnboarding({ onboarded: false })).toBe(true);
    expect(needsOnboarding({ onboarded: true })).toBe(false);
    expect(needsOnboarding({})).toBe(false);
    expect(needsOnboarding(null)).toBe(false);
  });

  it('continues to a safe next path or Home', () => {
    expect(afterOnboardingPath('/python/topics/gil')).toBe('/python/topics/gil');
    expect(afterOnboardingPath('https://evil.com')).toBe('/home');
    expect(afterOnboardingPath(null)).toBe('/home');
  });
});

describe('createLastPathSaver', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('saves the latest path once the delay passes without changes', () => {
    const save = vi.fn(() => Promise.resolve());
    const saver = createLastPathSaver({ save, delay: 1500 });
    saver.schedule('/python');
    vi.advanceTimersByTime(1000);
    saver.schedule('/python/topics/gil');
    vi.advanceTimersByTime(1499);
    expect(save).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(save).toHaveBeenCalledExactlyOnceWith('/python/topics/gil', { keepalive: false });
  });

  it('flushes the pending path at once (keepalive when the page is hidden) and skips repeats', async () => {
    const save = vi.fn(() => Promise.resolve());
    const saver = createLastPathSaver({ save, delay: 1500, initialPath: '/home' });
    saver.schedule('/home');
    await saver.flush();
    expect(save).not.toHaveBeenCalled();
    saver.schedule('/python');
    await saver.flush({ keepalive: true });
    expect(save).toHaveBeenCalledExactlyOnceWith('/python', { keepalive: true });
    vi.advanceTimersByTime(5000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('ignores failed saves and forgets the pending path when cancelled', async () => {
    const save = vi.fn(() => Promise.reject(new Error('offline')));
    const saver = createLastPathSaver({ save, delay: 100 });
    saver.schedule('/python');
    await expect(saver.flush()).resolves.toBeUndefined();
    saver.schedule('/javascript');
    saver.cancel();
    vi.advanceTimersByTime(1000);
    expect(save).toHaveBeenCalledTimes(1);
  });
});

describe('forms', () => {
  it('checks sign-up fields with plain messages', () => {
    expect(validateSignup({ name: ' ', email: 'ada', password: 'short' })).toEqual({
      name: 'Enter your name.',
      email: 'Enter an email address like name@example.com.',
      password: 'Use at least 8 characters.',
    });
    expect(validateSignup({ name: 'Ada', email: ' ada@example.com ', password: 'long enough' })).toEqual({});
  });

  it('checks sign-in fields', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({
      email: 'Enter your email address.',
      password: 'Enter your password.',
    });
  });

  it('rates passwords roughly', () => {
    expect(passwordStrength('abc')).toBe('too_short');
    expect(passwordStrength('abcdefgh')).toBe('weak');
    expect(passwordStrength('Abcdefg1')).toBe('fair');
    expect(passwordStrength('Abcdefgh1!xy')).toBe('strong');
    expect(passwordStrength('correct horse battery')).toBe('strong');
  });

  it('gates the sign-up and delete buttons', () => {
    expect(canSubmitSignup(false, false)).toBe(false);
    expect(canSubmitSignup(true, true)).toBe(false);
    expect(canSubmitSignup(true, false)).toBe(true);
    expect(canConfirmDeletion('', false)).toBe(false);
    expect(canConfirmDeletion('secret', true)).toBe(false);
    expect(canConfirmDeletion('secret', false)).toBe(true);
  });

  it('makes initials for the avatar', () => {
    expect(initials('Ada Lovelace')).toBe('AL');
    expect(initials('ada')).toBe('A');
    expect(initials('  Grace  Brewster Hopper ')).toBe('GH');
    expect(initials('')).toBe('?');
  });
});
