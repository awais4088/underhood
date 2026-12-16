// What the learner sees for an error: a short title, one or two plain sentences and one action.
// The single place that maps backend error codes (see docs/ARCHITECTURE.md, "Errors") to words.
// Rules (frontend/README.md, "Error messages"): plain words, say what happened and the one thing to do
// next, no status codes or technical terms, no blame. Technical detail stays in logs.

export const ERROR_ACTIONS = {
  RETRY: 'retry', // "Try again" (only shown when the caller passes onRetry)
  RELOAD: 'reload', // "Reload page"
  BACK: 'back', // "Go back"
  NONE: 'none', // the message itself says what to do (e.g. shorten the answer)
};

export const DEFAULT_ERROR_TITLE = 'Something went wrong';
export const NETWORK_ERROR_CODE = 'network';
const SERVER_ERROR_CODE = 'server_error';

// Shown when the request never reached the server, and for any error we have no friendly words for.
export const NETWORK_ERROR_MESSAGE =
  "We couldn't reach Underhood. Check that the app is running, then try again.";
export const GENERIC_ERROR_MESSAGE = 'Something went wrong on our side. Try again in a moment.';
const GENERIC_CLIENT_ERROR_MESSAGE = "Something didn't work. Reload the page and try again.";

// By the backend's `code`. `title` replaces the caller's title (which names the failed action) for
// failures that are about the AI or the connection, not the action. `message` is used only when the
// server sent no friendly `detail` of its own.
export const KNOWN_ERRORS = {
  [NETWORK_ERROR_CODE]: {
    title: "Can't reach Underhood",
    message: NETWORK_ERROR_MESSAGE,
    action: ERROR_ACTIONS.RETRY,
  },
  [SERVER_ERROR_CODE]: {
    title: DEFAULT_ERROR_TITLE,
    message: GENERIC_ERROR_MESSAGE,
    action: ERROR_ACTIONS.RETRY,
  },
  ai_error: {
    title: 'The AI ran into a problem',
    message: 'The AI ran into a problem. Try again in a moment.',
    action: ERROR_ACTIONS.RETRY,
  },
  ai_rate_limited: {
    title: 'The AI is busy',
    message:
      'Lots of people are using the AI right now. We kept trying for you; give it a minute, then try again.',
    action: ERROR_ACTIONS.RETRY,
  },
  ai_reply_too_long: {
    title: "The AI couldn't finish",
    message: 'This took the AI too long to write. Try again.',
    action: ERROR_ACTIONS.RETRY,
  },
  ai_bad_reply: {
    title: 'The AI tripped up',
    message: "The AI's answer came back incomplete. Try again.",
    action: ERROR_ACTIONS.RETRY,
  },
  ai_unreachable: {
    title: "Can't reach the AI",
    message: "We couldn't reach the AI. Check your internet connection, then try again.",
    action: ERROR_ACTIONS.RETRY,
  },
  ai_timeout: {
    title: 'The AI is taking too long',
    message: 'The AI took too long to answer. Try again.',
    action: ERROR_ACTIONS.RETRY,
  },
  ai_key_rejected: {
    title: "The AI key wasn't accepted",
    message: "The AI didn't accept the API key. Check LLM_API_KEY in backend/.env, then restart the backend.",
    action: ERROR_ACTIONS.NONE,
  },
  ai_unavailable: {
    title: "The AI isn't available",
    message: "The AI isn't available right now. Try again in a moment.",
    action: ERROR_ACTIONS.RETRY,
  },
  ai_not_configured: {
    title: "AI isn't set up",
    message: "The AI isn't set up yet. Add LLM_API_KEY to backend/.env, then restart the backend.",
    action: ERROR_ACTIONS.NONE,
  },
  // Rejected actions: the caller's title stays ("Couldn't start the quiz"); the server says why.
  not_found: { message: "We couldn't find that. Go back and pick it again.", action: ERROR_ACTIONS.BACK },
  locked: {
    message: 'This is locked for now. Complete the earlier topics to unlock it.',
    action: ERROR_ACTIONS.NONE,
  },
  // Personal learning paths (docs/LEARNING_PATHS.md). `path_not_built` is part of opening a track (the
  // path is built, then the track shows); it only reaches the learner if building it fails.
  path_not_built: {
    title: 'Your learning path is not ready',
    message: "Your learning path for this track isn't ready yet. Try again in a moment.",
    action: ERROR_ACTIONS.RETRY,
  },
  not_in_path: {
    title: 'Not part of your path',
    message: "This topic isn't part of your learning path.",
    action: ERROR_ACTIONS.NONE,
  },
  // Tracks a learner has chosen (docs/LEARNING_PATHS.md, "Chosen tracks").
  track_not_added: {
    title: 'Add this track first',
    message: "This track isn't on your list yet. Add it to start learning.",
    action: ERROR_ACTIONS.NONE,
  },
  track_in_use: {
    title: "Couldn't remove the track",
    message: "You've already started this track, so it stays on your list.",
    action: ERROR_ACTIONS.NONE,
  },
  conflict: {
    message: 'This changed in the meantime. Reload the page to see the latest.',
    action: ERROR_ACTIONS.RELOAD,
  },
  invalid_request: { message: GENERIC_CLIENT_ERROR_MESSAGE, action: ERROR_ACTIONS.NONE },
  // Accounts (docs/AUTH.md). The forms show these next to the button, which is the retry.
  email_taken: {
    title: 'This email already has an account',
    message: 'An account with this email already exists. Sign in instead.',
    action: ERROR_ACTIONS.NONE,
  },
  // No title: the caller's ("Couldn't sign you in", "Couldn't delete your account") fits better.
  invalid_credentials: {
    message: "That email and password don't match. Check them and try again.",
    action: ERROR_ACTIONS.NONE,
  },
  too_many_attempts: {
    title: 'Too many attempts',
    message: 'There were too many attempts. Wait a few minutes, then try again.',
    action: ERROR_ACTIONS.NONE,
  },
  session_expired: {
    title: 'Your session ended',
    message: 'Your session ended. Sign in again to continue.',
    action: ERROR_ACTIONS.NONE,
  },
  auth_required: {
    title: 'Sign in to continue',
    message: 'Sign in again to continue.',
    action: ERROR_ACTIONS.NONE,
  },
  token_expired: {
    title: 'Sign in to continue',
    message: 'Sign in again to continue.',
    action: ERROR_ACTIONS.NONE,
  },
  bad_request: { message: GENERIC_CLIENT_ERROR_MESSAGE, action: ERROR_ACTIONS.RELOAD },
};

// A friendly code for an error: the backend's own, or one from the status when there is none
// (status 0: the request never reached the server; a 5xx without a code: the server or a proxy broke).
export function errorCode(error) {
  if (error?.code && KNOWN_ERRORS[error.code]) return error.code;
  if (error?.status === 0) return NETWORK_ERROR_CODE;
  if (error?.status >= 500) return SERVER_ERROR_CODE;
  if (error?.status === 404) return 'not_found';
  if (error?.status >= 400) return 'bad_request';
  return null;
}

// The server's `detail` is written for the learner when the response carries one of our codes.
function serverMessage(data) {
  return data?.code && typeof data.detail === 'string' && data.detail.trim() ? data.detail : null;
}

// { title, message, action } for any error:
// - an API error (from apiClient: status, code, data) gets the friendly words for its code, keeping the
//   server's own friendly detail;
// - a plain object `{ message }` is a message the app wrote itself and is shown as is;
// - anything else (an unexpected exception) never shows its raw text.
export function describeError(error, title = DEFAULT_ERROR_TITLE) {
  if (!error) return null;
  const isApiError = typeof error.status === 'number';
  if (!isApiError) {
    const isAppMessage = !(error instanceof Error) && typeof error.message === 'string';
    return {
      title,
      message: isAppMessage ? error.message : GENERIC_ERROR_MESSAGE,
      action: ERROR_ACTIONS.RETRY,
      code: null,
    };
  }
  const code = errorCode(error);
  const known = KNOWN_ERRORS[code] ?? KNOWN_ERRORS[SERVER_ERROR_CODE];
  return {
    title: known.title ?? title,
    message: serverMessage(error.data) ?? known.message,
    action: known.action,
    code,
  };
}

// Just the sentence, for small inline errors ("Couldn't save. …").
export const errorMessage = (error) => describeError(error)?.message ?? '';
