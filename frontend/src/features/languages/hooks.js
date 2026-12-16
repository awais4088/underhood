import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { languagesApi } from './api';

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
