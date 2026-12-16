import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { queryKeys } from '@/lib/queryKeys';
import { clearChallengeDraft, getChallengeDraft, saveChallengeDraft } from '@/lib/storage';
import { RUNNER_CRASHED_MESSAGE } from '@/runtimes/constants';
import { getRunner } from '@/runtimes/registry';
import { RunnerError } from '@/runtimes/workerRequest';
import { challengesApi } from './api';
import { getLastRun, saveLastRun } from './store';

// ---------------------------------------------------------------- server data

// All challenge attempts for a topic, newest first.
export function useTopicChallenges(languageId, topicId) {
  return useQuery({
    queryKey: queryKeys.languages.topicChallenges(languageId, topicId),
    queryFn: ({ signal }) => challengesApi.listForTopic(languageId, topicId, { signal }),
    enabled: Boolean(languageId && topicId),
  });
}

// Starting a challenge abandons the topic's previous in-progress one, so the list is refetched.
export function useStartChallenge(languageId, topicId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => challengesApi.start(languageId, topicId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.languages.topicChallenges(languageId, topicId) }),
  });
}

// Records the result of tests that ran in the browser, or (without test counts) sends a hands-on task's
// answer for the AI review. The submitted code is saved on the server, so the local draft is no longer
// needed.
export function useSubmitChallenge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ challengeId, code, testsPassed, testsTotal }) =>
      challengesApi.submit(challengeId, { code, testsPassed, testsTotal }),
    onSuccess: (_challenge, { challengeId }) => {
      clearChallengeDraft(challengeId);
      queryClient.invalidateQueries({ queryKey: queryKeys.languages.all });
    },
  });
}

// ---------------------------------------------------------------- client state

// The code in a challenge's editor. While the challenge is in progress, every change is saved as a
// local draft (lib/storage), so the code survives switching tabs, pages and reloads.
export function useChallengeCode(challenge) {
  const isInProgress = challenge.status === ATTEMPT_STATUS.IN_PROGRESS;
  const [code, setCode] = useState(() => {
    const draft = isInProgress ? getChallengeDraft(challenge.id) : null;
    return draft ?? challenge.code ?? challenge.challenge.starter_code;
  });

  const updateCode = useCallback(
    (nextCode) => {
      setCode(nextCode);
      if (isInProgress) saveChallengeDraft(challenge.id, nextCode);
    },
    [challenge.id, isInProgress],
  );

  return [code, updateCode];
}

const IDLE_RUN = { status: 'idle', statusText: '', output: null, code: null };

// Runs a challenge's tests in the browser with the runner for `runnerId` (the track's `editor.runner`).
// `runTests({ code, ...runRequest(spec) })` (utils.js) sends what the runner's format needs. The last
// run of each challenge is remembered for the session (./store.js).
// run: { status: 'idle' | 'running' | 'done', statusText, output: { results, stdout, error }, code }
export function useTestRunner(runnerId, challengeId) {
  const runner = getRunner(runnerId);
  const [run, setRun] = useState(() => getLastRun(challengeId) ?? IDLE_RUN);

  const runTests = useCallback(
    async ({ code, ...request }) => {
      if (!runner) return;
      setRun({ status: 'running', statusText: 'Running tests…', output: null, code });
      let output;
      try {
        output = await runner.run({
          ...request,
          code,
          onStatus: (statusText) => setRun((current) => ({ ...current, statusText })),
        });
      } catch (error) {
        // The runner failed, not the learner's code: a friendly message, the detail in the console.
        console.error('Test runner failed:', error, error?.detail ?? '');
        const message = error instanceof RunnerError ? error.message : RUNNER_CRASHED_MESSAGE;
        output = { results: [], stdout: '', error: message };
      }
      const finishedRun = { status: 'done', statusText: '', output, code };
      saveLastRun(challengeId, finishedRun);
      setRun(finishedRun);
    },
    [runner, challengeId],
  );

  return { isAvailable: Boolean(runner), run, runTests };
}
