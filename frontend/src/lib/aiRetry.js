// React Query retry settings for AI calls the learner is already waiting on (building a learning path,
// reading their onboarding message). When the AI provider is busy (`ai_rate_limited`), quietly try again
// after a pause instead of showing an error at once; the screen keeps its loading state meanwhile. The
// backend already waits and switches models, so this only covers the rare minute when all are busy.
export const AI_BUSY_RETRIES = 2;
export const AI_BUSY_RETRY_DELAY_MS = 20_000;

export function shouldRetryWhenAiBusy(failureCount, error) {
  return error?.code === 'ai_rate_limited' && failureCount < AI_BUSY_RETRIES;
}

export const aiBusyRetry = {
  retry: shouldRetryWhenAiBusy,
  retryDelay: AI_BUSY_RETRY_DELAY_MS,
};
