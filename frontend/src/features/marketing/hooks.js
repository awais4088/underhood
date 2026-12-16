import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { marketingApi } from './api';

// Every track with its name, color and size, for the landing page (public; no progress).
export function useCatalog() {
  return useQuery({
    queryKey: queryKeys.catalog,
    queryFn: ({ signal }) => marketingApi.catalog({ signal }),
    staleTime: 5 * 60 * 1000,
  });
}
