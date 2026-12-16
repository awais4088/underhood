import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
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
    mutationFn: () => assessmentsApi.start(languageId, topicId),
    onSuccess: (assessment) => {
      // Starting abandons the topic's previous in-progress assessment, so cached attempts are outdated.
      queryClient.invalidateQueries({ queryKey: queryKeys.assessments });
      queryClient.invalidateQueries({ queryKey: queryKeys.languages.topicAssessments(languageId, topicId) });
      queryClient.setQueryData(queryKeys.assessment(assessment.id), assessment);
    },
  });
}

export function useSubmitAssessment(assessmentId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (answers) => assessmentsApi.submit(assessmentId, answers),
    onSuccess: (assessment) => {
      queryClient.setQueryData(queryKeys.assessment(assessmentId), assessment);
      // Scores, unlocks and mastery all change: refresh every progress view.
      queryClient.invalidateQueries({ queryKey: queryKeys.languages.all });
    },
  });
}
