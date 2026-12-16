import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMutationStatus } from '@/hooks/useMutationStatus';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { queryKeys } from '@/lib/queryKeys';
import { clearQuizDraft, getQuizDraft, saveQuizDraft } from '@/lib/storage';
import { assessmentsApi } from './api';

export function useTopicAssessments(languageId, topicId) {
  return useQuery({
    queryKey: queryKeys.languages.topicAssessments(languageId, topicId),
    queryFn: ({ signal }) => assessmentsApi.listForTopic(languageId, topicId, { signal }),
    enabled: Boolean(languageId && topicId),
  });
}

export function useAssessment(assessmentId) {
  return useQuery({
    queryKey: queryKeys.assessment(assessmentId),
    queryFn: ({ signal }) => assessmentsApi.get(assessmentId, { signal }),
    enabled: Number.isInteger(assessmentId),
  });
}

export function useStartAssessment(languageId, topicId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: queryKeys.startAssessment(languageId, topicId),
    mutationFn: () => assessmentsApi.start(languageId, topicId),
    onSuccess: (assessment) => {
      // Starting abandons the topic's previous in-progress assessment, so cached attempts are outdated.
      queryClient.invalidateQueries({ queryKey: queryKeys.assessments });
      queryClient.invalidateQueries({ queryKey: queryKeys.languages.topicAssessments(languageId, topicId) });
      queryClient.setQueryData(queryKeys.assessment(assessment.id), assessment);
    },
  });
}

// Whether a quiz for this topic is being written (from any start button), and the latest error.
export function useStartAssessmentStatus(languageId, topicId) {
  return useMutationStatus(queryKeys.startAssessment(languageId, topicId));
}

export function useSubmitAssessment(assessmentId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (answers) => assessmentsApi.submit(assessmentId, answers),
    onSuccess: (assessment) => {
      // Graded and stored on the server, so the local draft is no longer needed.
      if (assessment.status === ATTEMPT_STATUS.COMPLETED) clearQuizDraft(assessmentId);
      queryClient.setQueryData(queryKeys.assessment(assessmentId), assessment);
      // Scores, unlocks and mastery all change: refresh every progress view.
      queryClient.invalidateQueries({ queryKey: queryKeys.languages.all });
    },
  });
}

// ---- client state ----

const isAnswered = (answer) => answer !== null && answer !== undefined && answer !== '';

// The answers of a quiz in progress, one per question (option index, text or null). Every change is
// saved as a local draft (lib/storage) by attempt id, so answers survive reloads and leaving the page.
export function useQuizAnswers(assessment) {
  const questionCount = assessment.questions.length;
  const [answers, setAnswers] = useState(() => {
    const draft = getQuizDraft(assessment.id);
    return draft?.length === questionCount ? draft : assessment.questions.map(() => null);
  });

  const setAnswer = useCallback(
    (index, value) =>
      setAnswers((current) => {
        const next = current.map((answer, answerIndex) => (answerIndex === index ? value : answer));
        saveQuizDraft(assessment.id, next);
        return next;
      }),
    [assessment.id],
  );

  const unansweredIndexes = answers.flatMap((answer, index) => (isAnswered(answer) ? [] : [index]));
  return { answers, setAnswer, unansweredIndexes };
}
