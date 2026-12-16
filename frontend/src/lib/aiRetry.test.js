import { describe, expect, it } from 'vitest';
import { AI_BUSY_RETRIES, shouldRetryWhenAiBusy } from './aiRetry';

describe('shouldRetryWhenAiBusy', () => {
  it('retries a busy AI a limited number of times', () => {
    const busy = { code: 'ai_rate_limited' };
    expect(shouldRetryWhenAiBusy(0, busy)).toBe(true);
    expect(shouldRetryWhenAiBusy(AI_BUSY_RETRIES - 1, busy)).toBe(true);
    expect(shouldRetryWhenAiBusy(AI_BUSY_RETRIES, busy)).toBe(false);
  });

  it('never retries other errors', () => {
    expect(shouldRetryWhenAiBusy(0, { code: 'ai_bad_reply' })).toBe(false);
    expect(shouldRetryWhenAiBusy(0, { code: 'invalid_request' })).toBe(false);
    expect(shouldRetryWhenAiBusy(0, new Error('network'))).toBe(false);
  });
});
