import { describe, expect, it } from 'vitest';
import { ApiError } from './apiClient';
import {
  DEFAULT_ERROR_TITLE,
  describeError,
  ERROR_ACTIONS,
  errorCode,
  GENERIC_ERROR_MESSAGE,
  KNOWN_ERRORS,
  NETWORK_ERROR_MESSAGE,
} from './errors';

const apiError = (status, data = null) => new ApiError(status, data);
const JARGON = /\b(502|503|500|404|422|output limit|model|payload|JSON|provider|undefined|null)\b/;

describe('describeError', () => {
  it('keeps the server’s friendly detail and uses the title for AI failures', () => {
    const error = apiError(502, {
      code: 'ai_reply_too_long',
      detail: 'This took the AI too long to write. Try again.',
    });
    expect(describeError(error, "Couldn't start the quiz")).toEqual({
      title: "The AI couldn't finish",
      message: 'This took the AI too long to write. Try again.',
      action: ERROR_ACTIONS.RETRY,
      code: 'ai_reply_too_long',
    });
  });

  it('keeps the caller’s title for rejected actions', () => {
    const error = apiError(403, {
      code: 'locked',
      detail: 'Complete “Scope” first to unlock this topic.',
    });
    const described = describeError(error, "Couldn't start the quiz");
    expect(described.title).toBe("Couldn't start the quiz");
    expect(described.message).toBe('Complete “Scope” first to unlock this topic.');
    expect(described.action).toBe(ERROR_ACTIONS.NONE);
  });

  it('offers a reload for conflicts and going back for missing records', () => {
    expect(describeError(apiError(409, { code: 'conflict', detail: 'Changed.' })).action).toBe(
      ERROR_ACTIONS.RELOAD,
    );
    expect(describeError(apiError(404, { code: 'not_found', detail: 'Gone.' })).action).toBe(
      ERROR_ACTIONS.BACK,
    );
  });

  it('explains a request that never reached the server', () => {
    const described = describeError(apiError(0));
    expect(described.title).toBe("Can't reach Underhood");
    expect(described.message).toBe(NETWORK_ERROR_MESSAGE);
    expect(described.action).toBe(ERROR_ACTIONS.RETRY);
  });

  it('never shows status codes or raw bodies for responses without our code', () => {
    for (const [status, data] of [
      [500, null],
      [502, { detail: 'Bad Gateway' }],
      [504, '<html>Gateway Timeout</html>'],
    ]) {
      const described = describeError(apiError(status, data));
      expect(described.message).toBe(GENERIC_ERROR_MESSAGE);
      expect(described.message).not.toMatch(/\d{3}|Gateway/);
    }
    const oldValidation = apiError(422, { detail: [{ msg: 'field required', loc: ['body'] }] });
    expect(describeError(oldValidation).message).not.toContain('field required');
  });

  it('falls back to its own words for an unknown code', () => {
    const described = describeError(
      apiError(502, { code: 'something_new', detail: 'Plain words from the server.' }),
    );
    expect(described.message).toBe('Plain words from the server.');
    expect(described.title).toBe(DEFAULT_ERROR_TITLE);
  });

  it('shows app-written messages as is, but never raw exception text', () => {
    expect(describeError({ message: "The interviewer's reply didn't arrive." }).message).toBe(
      "The interviewer's reply didn't arrive.",
    );
    expect(describeError(new TypeError("Cannot read properties of undefined (reading 'x')")).message).toBe(
      GENERIC_ERROR_MESSAGE,
    );
    expect(describeError(null)).toBeNull();
  });

  it('gives ApiError a friendly message for inline use', () => {
    expect(apiError(0).message).toBe(NETWORK_ERROR_MESSAGE);
    expect(apiError(500).message).toBe(GENERIC_ERROR_MESSAGE);
  });
});

describe('account errors', () => {
  it('keeps the server’s words and the caller’s title for a wrong password', () => {
    const error = apiError(401, { code: 'invalid_credentials', detail: 'Wrong email or password.' });
    expect(describeError(error, "Couldn't delete your account")).toEqual({
      title: "Couldn't delete your account",
      message: 'Wrong email or password.',
      action: ERROR_ACTIONS.NONE,
      code: 'invalid_credentials',
    });
    for (const code of ['email_taken', 'too_many_attempts', 'session_expired', 'invalid_request']) {
      expect(errorCode(apiError(400, { code })), code).toBe(code);
    }
  });
});

describe('errorCode', () => {
  it('derives a code from the status when the server sent none', () => {
    expect(errorCode(apiError(0))).toBe('network');
    expect(errorCode(apiError(503))).toBe('server_error');
    expect(errorCode(apiError(404))).toBe('not_found');
    expect(errorCode(apiError(400))).toBe('bad_request');
    expect(errorCode(apiError(502, { code: 'ai_rate_limited' }))).toBe('ai_rate_limited');
  });
});

describe('learning path and track errors', () => {
  it('keeps the learner on track with friendly words', () => {
    const notInPath = describeError(
      apiError(404, { code: 'not_in_path', detail: "This topic isn't part of your learning path." }),
      "Couldn't open the topic",
    );
    expect(notInPath.code).toBe('not_in_path');
    expect(notInPath.message).toBe("This topic isn't part of your learning path.");
    expect(notInPath.action).toBe(ERROR_ACTIONS.NONE);
    expect(errorCode(apiError(404, { code: 'path_not_built' }))).toBe('path_not_built');
    expect(describeError(apiError(409, { code: 'track_in_use' })).action).toBe(ERROR_ACTIONS.NONE);
    expect(describeError(apiError(409, { code: 'track_not_added' })).title).toBe('Add this track first');
    expect(describeError(apiError(503, { code: 'ai_unavailable' })).action).toBe(ERROR_ACTIONS.RETRY);
  });
});

describe('KNOWN_ERRORS', () => {
  it('follows the message rules: short title, at most two sentences, no jargon', () => {
    for (const [code, { title, message }] of Object.entries(KNOWN_ERRORS)) {
      if (title) expect(title.split(' ').length, code).toBeLessThanOrEqual(6);
      expect(message.split(/(?<=\.) /).length, code).toBeLessThanOrEqual(2);
      // The AI setup messages may name backend/.env: only the developer running the app sees them.
      expect(message.replace('backend/.env', ''), code).not.toMatch(JARGON);
    }
  });
});
