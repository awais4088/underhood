import { useEffect, useState } from 'react';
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

// ---- client state ----

// Scroll spy: the id of the element (from `elementIds`) nearest the top of the screen, below the sticky
// header and tab bar. Returns the first id until something scrolls past.
export function useActiveSection(elementIds) {
  const [activeId, setActiveId] = useState(null);
  const idsKey = elementIds.join('|');

  useEffect(() => {
    const ids = idsKey ? idsKey.split('|') : [];
    if (ids.length === 0) return undefined;
    const visible = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) =>
          entry.isIntersecting ? visible.add(entry.target.id) : visible.delete(entry.target.id),
        );
        const firstVisible = ids.find((id) => visible.has(id));
        if (firstVisible) setActiveId(firstVisible);
      },
      { rootMargin: '-130px 0px -55% 0px' },
    );
    ids.forEach((id) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [idsKey]);

  return activeId;
}
