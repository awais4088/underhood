import { createContext, useContext } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '@/features/auth/hooks';
import { queryKeys } from '@/lib/queryKeys';
import { languagesApi } from './api';
import { splitTracksByEnrollment } from './utils';

// Every language track with its progress summary.
export function useLanguages() {
  return useQuery({
    queryKey: queryKeys.languages.all,
    queryFn: ({ signal }) => languagesApi.list({ signal }),
  });
}

// One track: summary, roadmap, evaluation and dashboard lists.
export function useLanguage(languageId) {
  return useQuery({
    queryKey: queryKeys.languages.detail(languageId),
    queryFn: ({ signal }) => languagesApi.get(languageId, { signal }),
    enabled: Boolean(languageId),
  });
}

// One language's summary (name, color, editor config), taken from the cached list.
export function useLanguageSummary(languageId) {
  const languagesQuery = useLanguages();
  return {
    ...languagesQuery,
    data: languagesQuery.data?.find((language) => language.id === languageId),
  };
}

// The tracks the learner sees in lists (Home, the track switcher): the ones they chose, or every track for
// internal users. `others` are the tracks they can add. Same query as useLanguages.
export function useEnrolledTracks() {
  const user = useCurrentUser();
  const languagesQuery = useLanguages();
  const { enrolled, others } = splitTracksByEnrollment(languagesQuery.data, user);
  return { ...languagesQuery, data: enrolled, others };
}

// Adds a track to the learner's list; every track view then refreshes.
export function useAddTrack() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: languagesApi.addTrack,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.languages.all }),
  });
}

// Removes a track the learner hasn't started (409 track_in_use otherwise).
export function useRemoveTrack() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: languagesApi.removeTrack,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.languages.all }),
  });
}

// ---- client state ----

// Shared state of the curriculum tree in the track sidebar (open modules, filter, search), provided by
// CurriculumTreeProvider, so pages can reveal a module in the sidebar (`revealModule(moduleId)`).
export const CurriculumTreeContext = createContext(null);

export function useCurriculumTree() {
  const context = useContext(CurriculumTreeContext);
  if (!context) throw new Error('useCurriculumTree must be used inside CurriculumTreeProvider.');
  return context;
}
