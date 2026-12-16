import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/queryKeys';
import { topicsApi } from './api';
import { TOPIC_TABS } from './constants';

export function useTopic(languageId, topicId) {
  return useQuery({
    queryKey: queryKeys.languages.topic(languageId, topicId),
    queryFn: ({ signal }) => topicsApi.get(languageId, topicId, { signal }),
    enabled: Boolean(languageId && topicId),
  });
}

// Lessons are generated once by the AI and cached on the server, so they never go stale here. Pass
// `isUnlocked: false` for a locked topic: its lesson is never fetched (fetching one can start an AI call,
// and the server refuses locked topics).
export function useLesson(languageId, topicId, { isUnlocked = true } = {}) {
  return useQuery({
    queryKey: queryKeys.lesson(languageId, topicId),
    queryFn: ({ signal }) => topicsApi.getLesson(languageId, topicId, { signal }),
    enabled: Boolean(languageId && topicId && isUnlocked),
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
    onSuccess: (_data, learned) => {
      if (learned) toast.success('Marked as read');
      return queryClient.invalidateQueries({ queryKey: queryKeys.languages.all });
    },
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

const TAB_VALUES = new Set(Object.values(TOPIC_TABS));
// Older links used ?tab=assessment for the Quiz tab.
const TAB_ALIASES = { assessment: TOPIC_TABS.QUIZ };

// The open tab of the topic page, kept in the URL (?tab=) so links can open a tab. Returns
// [activeTab, openTab]; any component on the page (tabs, topic path) can switch tabs.
export function useTopicTab() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('tab');
  const tab = TAB_ALIASES[requested] ?? requested;
  const activeTab = TAB_VALUES.has(tab) ? tab : TOPIC_TABS.LESSON;
  const openTab = useCallback(
    (nextTab) => setSearchParams({ tab: nextTab }, { replace: true }),
    [setSearchParams],
  );
  return [activeTab, openTab];
}
