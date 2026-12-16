import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useMutationStatus } from '@/hooks/useMutationStatus';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { queryKeys } from '@/lib/queryKeys';
import { interviewsApi } from './api';
import { INTERVIEW_ROLES } from './constants';

// ---------------------------------------------------------------- server data

// Interview history for a language. filters: { topicId, status }
export function useInterviews(languageId, filters = {}) {
  return useQuery({
    queryKey: queryKeys.languages.interviews(languageId, filters),
    queryFn: ({ signal }) => interviewsApi.list(languageId, filters, { signal }),
    enabled: Boolean(languageId),
  });
}

export function useInterview(interviewId) {
  return useQuery({
    queryKey: queryKeys.interview(interviewId),
    queryFn: ({ signal }) => interviewsApi.get(interviewId, { signal }),
    enabled: Number.isInteger(interviewId),
  });
}

// Every interview action returns the updated interview: cache it, then refresh progress views.
function useInterviewMutation(mutationFn, mutationKey) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey,
    mutationFn,
    onSuccess: (interview) => {
      queryClient.setQueryData(queryKeys.interview(interview.id), interview);
      queryClient.invalidateQueries({ queryKey: queryKeys.languages.all });
    },
  });
}

export function useStartInterview(languageId) {
  return useInterviewMutation(
    (topicIds) => interviewsApi.start(languageId, topicIds),
    queryKeys.startInterview(languageId),
  );
}

// Whether an interview is being prepared in this track (from any start button), and the latest error.
export function useStartInterviewStatus(languageId) {
  return useMutationStatus(queryKeys.startInterview(languageId));
}

export function useAnswerInterview(interviewId) {
  return useInterviewMutation((content) => interviewsApi.answer(interviewId, content));
}

export function useContinueInterview(interviewId) {
  return useInterviewMutation(() => interviewsApi.continue(interviewId));
}

export function useAbandonInterview(interviewId) {
  return useInterviewMutation(() => interviewsApi.abandon(interviewId));
}

// ---------------------------------------------------------------- client state

const READ_ALOUD_STORAGE_KEY = 'interview-read-aloud';

// Reads each new interviewer question aloud once, while the (remembered) setting is on.
// The first question counts as new too; turning the setting on doesn't repeat questions already shown.
export function useReadQuestionsAloud(turns) {
  const speech = useSpeechSynthesis();
  const [isOn, setIsOn] = useLocalStorage(READ_ALOUD_STORAGE_KEY, false);
  const lastSeenQuestionIndex = useRef(-1);
  const latestQuestionIndex = turns.findLastIndex((turn) => turn.role === INTERVIEW_ROLES.INTERVIEWER);
  const latestQuestion = turns[latestQuestionIndex]?.content;

  const { speak } = speech;
  useEffect(() => {
    if (latestQuestionIndex <= lastSeenQuestionIndex.current) return;
    lastSeenQuestionIndex.current = latestQuestionIndex;
    if (isOn) speak(latestQuestion);
  }, [latestQuestionIndex, latestQuestion, isOn, speak]);

  function toggle() {
    if (isOn) speech.cancel();
    setIsOn(!isOn);
  }

  return { isSupported: speech.isSupported, isOn, toggle };
}
