import { aiBusyRetry } from '@/lib/aiRetry';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '@/features/auth/hooks';
import { queryKeys } from '@/lib/queryKeys';
import { pathsApi } from './api';
import { PATH_STATE } from './constants';
import { learningPathState, nextMessageIndex, shouldLoadLearningPath } from './utils';

// The learner's path in a track. A 404 path_not_built is an answer here (no path yet), not a failure.
export function useLearningPath(languageId, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.languages.path(languageId),
    queryFn: ({ signal }) => pathsApi.get(languageId, { signal }),
    enabled: Boolean(languageId) && enabled,
    staleTime: 5 * 60 * 1000,
  });
}

// Builds the path (10 to 30 s of AI work), then refreshes every view of the track and Home's counts.
export function useBuildLearningPath(languageId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => pathsApi.build(languageId),
    ...aiBusyRetry,
    onSuccess: (path) => {
      queryClient.setQueryData(queryKeys.languages.path(languageId), path);
      return queryClient.invalidateQueries({
        queryKey: queryKeys.languages.all,
        predicate: (query) => query.queryKey[2] !== 'path',
      });
    },
  });
}

// What opening a track waits for (PATH_STATE): loads the learner's path and, when there is none yet,
// builds it once. Returns { state, retry }. Mount it per track (key it by the track id).
export function useLearningPathGate(languageId) {
  const user = useCurrentUser();
  const shouldLoad = shouldLoadLearningPath(user);
  const pathQuery = useLearningPath(languageId, { enabled: shouldLoad });
  const buildMutation = useBuildLearningPath(languageId);
  const state = learningPathState({ shouldLoad, pathQuery, buildMutation });
  const { isIdle, mutate } = buildMutation;
  const hasStartedRef = useRef(false);

  // Once per mount (StrictMode runs effects twice); "Try again" builds again after a failure.
  useEffect(() => {
    if (state !== PATH_STATE.BUILDING || !isIdle || hasStartedRef.current) return;
    hasStartedRef.current = true;
    mutate();
  }, [state, isIdle, mutate]);

  return { state, error: buildMutation.error, retry: () => buildMutation.mutate() };
}

// ---- client state ----

// The index of the message to show, moving to the next one every `intervalMs` (wrapping around).
export function useRotatingIndex(count, intervalMs) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (count < 2) return undefined;
    const timer = setInterval(() => setIndex((current) => nextMessageIndex(current, count)), intervalMs);
    return () => clearInterval(timer);
  }, [count, intervalMs]);
  return index;
}
