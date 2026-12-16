// Limits and states of accounts (docs/AUTH.md, "Rules").

export const NAME_MAX_LENGTH = 60;
export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

// Longest path the server keeps as `last_path`.
export const LAST_PATH_MAX_LENGTH = 300;
// Wait this long after the last page change before saving `last_path` on the server.
export const LAST_PATH_SAVE_DELAY_MS = 1500;

// Where the session stands: being restored on page load, signed in, or signed out.
export const AUTH_STATUS = {
  LOADING: 'loading',
  SIGNED_IN: 'signed_in',
  SIGNED_OUT: 'signed_out',
};

// Which form produced a new session: sign-up always continues to Home (after onboarding); sign-in
// returns the learner to where they were.
export const AUTH_MODE = { SIGNUP: 'signup', LOGIN: 'login' };

// Pages that are never a place to return to (landing, sign-in, onboarding, legal pages).
export const NON_APP_PATHS = ['/', '/login', '/signup', '/onboarding', '/terms', '/privacy'];

// First path segments of signed-in pages that are not a track (track ids can't use them, docs/AUTH.md).
export const NON_TRACK_SEGMENTS = [
  'home',
  'settings',
  'onboarding',
  'account',
  'login',
  'signup',
  'terms',
  'privacy',
];

// Password strength levels shown under the sign-up password field, weakest first.
export const PASSWORD_STRENGTH = {
  too_short: { label: `Use at least ${PASSWORD_MIN_LENGTH} characters`, level: 0 },
  weak: { label: 'Weak: add numbers, symbols or more words', level: 1 },
  fair: { label: 'Fair: a few more characters make it stronger', level: 2 },
  strong: { label: 'Strong password', level: 3 },
};
