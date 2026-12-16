import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { topicsApi } from './api';

export function useTopic(languageId, topicId) {
  return useQuery({
    queryKey: queryKeys.languages.topic(languageId, topicId),
    queryFn: ({ signal }) => topicsApi.get(languageId, topicId, { signal }),
    enabled: Boolean(languageId && topicId),
  });
}

// Lessons are generated once by the AI and cached on the server, so they never go stale here.
export function useLesson(languageId, topicId) {
  return useQuery({
    queryKey: queryKeys.lesson(languageId, topicId),
    queryFn: ({ signal }) => topicsApi.getLesson(languageId, topicId, { signal }),
    enabled: Boolean(languageId && topicId),
    staleTime: Infinity,
  });
}

export function useRegenerateLesson(languageId, topicId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => topicsApi.regenerateLesson(languageId, topicId),
    onSuccess: (lesson) => queryClient.setQueryData(queryKeys.lesson(languageId, topicId), lesson),
  });
}

// Pass true to mark the topic as learned, false to undo.
export function useSetTopicLearned(languageId, topicId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (learned) =>
      learned ? topicsApi.markLearned(languageId, topicId) : topicsApi.unmarkLearned(languageId, topicId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.languages.all }),
  });
}
