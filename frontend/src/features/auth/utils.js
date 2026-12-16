// Pure helpers for accounts: which paths are safe to return to, where to go after signing in, the
// debounced "last page" saver, and form checks. No React; unit-tested in utils.test.js.
import { routes } from '@/lib/routes';
import {
  AUTH_MODE,
  EMAIL_MAX_LENGTH,
  LAST_PATH_MAX_LENGTH,
  NAME_MAX_LENGTH,
  NON_APP_PATHS,
  NON_TRACK_SEGMENTS,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from './constants';

// Any origin works: it only lets URL parse a relative path. A path that leaves it was not relative.
const PARSE_ORIGIN = 'https://underhood.invalid';

const pathnameOf = (path) => path.split(/[?#]/)[0];

// A path inside the app (pathname + search + hash) to send the learner to, or null. Rejects other sites
// ("//evil.com", "https://…", "/\evil.com"), the landing page and the sign-in pages.
export function safeNextPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null;
  if (value.includes('\\') || [...value].some((character) => character.charCodeAt(0) < 32)) return null;
  let url;
  try {
    url = new URL(value, PARSE_ORIGIN);
  } catch {
    return null;
  }
  if (url.origin !== PARSE_ORIGIN) return null;
  const path = `${url.pathname}${url.search}${url.hash}`;
  if (path.length > LAST_PATH_MAX_LENGTH) return null;
  return NON_APP_PATHS.includes(url.pathname.replace(/\/+$/, '') || '/') ? null : path;
}

// True for a page worth remembering as `last_path`.
export const isAppPath = (path) => safeNextPath(path) === path;

// True for a page inside a track ("/python/topics/gil"), not Home or Settings.
export function isTrackPath(path) {
  const firstSegment = pathnameOf(path).split('/')[1];
  return Boolean(firstSegment) && !NON_TRACK_SEGMENTS.includes(firstSegment);
}

// The learner still has to fill in the learning profile. A user payload without the field (an older
// backend) counts as done, so nobody gets stuck.
export const needsOnboarding = (user) => user?.onboarded === false;

// Where onboarding sends the learner when it's done: the page they wanted, else Home.
export const afterOnboardingPath = (next) => safeNextPath(next) ?? routes.home();

// The onboarding page, remembering `target` unless it is Home (where onboarding ends anyway).
export const onboardingPath = (target) =>
  routes.onboarding({ next: target && target !== routes.home() ? target : undefined });

// Where a new session goes (docs/AUTH.md, "Frontend flow"):
// - sign-up: Home, through onboarding;
// - sign-in: `next`, else the server's `last_path`, else this browser's last page, else Home; through
//   onboarding first when the profile is missing.
export function afterAuthPath({ mode, next, user, localLastPath }) {
  if (mode === AUTH_MODE.SIGNUP) return needsOnboarding(user) ? onboardingPath() : routes.home();
  const target =
    safeNextPath(next) ?? safeNextPath(user?.last_path) ?? safeNextPath(localLastPath) ?? routes.home();
  return needsOnboarding(user) ? onboardingPath(target) : target;
}

// Saves the last page visited on the server, at most once per `delay` ms of quiet. `flush` sends the
// pending path now (on sign-out, or with keepalive when the page is hidden); a path already saved is
// never sent again. `save(path, { keepalive })` returns a promise; its failures are ignored.
export function createLastPathSaver({ save, delay, initialPath = null, timers = globalThis }) {
  let savedPath = initialPath;
  let pendingPath = null;
  let timer = null;

  const clearTimer = () => {
    if (timer !== null) timers.clearTimeout(timer);
    timer = null;
  };

  function flush({ keepalive = false } = {}) {
    clearTimer();
    const path = pendingPath;
    pendingPath = null;
    if (path === null || path === savedPath) return Promise.resolve();
    savedPath = path;
    return Promise.resolve(save(path, { keepalive })).catch(() => {});
  }

  function schedule(path) {
    pendingPath = path;
    clearTimer();
    timer = timers.setTimeout(() => flush(), delay);
  }

  function cancel() {
    clearTimer();
    pendingPath = null;
  }

  return { schedule, flush, cancel };
}

// ---- forms ----

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailError(email) {
  const trimmed = email.trim();
  if (!trimmed) return 'Enter your email address.';
  if (trimmed.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(trimmed)) {
    return 'Enter an email address like name@example.com.';
  }
  return null;
}

// Field errors of the sign-up form: { name?, email?, password? } (empty when it can be sent).
export function validateSignup({ name, email, password }) {
  const errors = {};
  const trimmedName = name.trim();
  if (!trimmedName) errors.name = 'Enter your name.';
  else if (trimmedName.length > NAME_MAX_LENGTH) {
    errors.name = `Shorten your name to ${NAME_MAX_LENGTH} characters or fewer.`;
  }
  const emailProblem = emailError(email);
  if (emailProblem) errors.email = emailProblem;
  if (password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  } else if (password.length > PASSWORD_MAX_LENGTH) {
    errors.password = `Use ${PASSWORD_MAX_LENGTH} characters or fewer.`;
  }
  return errors;
}

// Field errors of the sign-in form.
export function validateLogin({ email, password }) {
  const errors = {};
  const emailProblem = emailError(email);
  if (emailProblem) errors.email = emailProblem;
  if (!password) errors.password = 'Enter your password.';
  return errors;
}

// A rough strength for the hint under the password: a key of PASSWORD_STRENGTH.
export function passwordStrength(password) {
  if (password.length < PASSWORD_MIN_LENGTH) return 'too_short';
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((pattern) => pattern.test(password)).length;
  if (password.length >= 14 || (password.length >= 10 && kinds >= 3)) return 'strong';
  if (password.length >= 10 || kinds >= 3) return 'fair';
  return 'weak';
}

// Up to two initials for the avatar: "Ada Lovelace" -> "AL", "ada" -> "A".
export function initials(name) {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const letters = words.length === 1 ? [words[0][0]] : [words[0][0], words.at(-1)[0]];
  return letters.join('').toUpperCase();
}

// The delete-account button works once a password is typed and nothing is being sent.
export const canConfirmDeletion = (password, isPending) => password.length > 0 && !isPending;

// The sign-up button works once the terms are accepted and nothing is being sent.
export const canSubmitSignup = (hasAcceptedTerms, isPending) => hasAcceptedTerms && !isPending;
