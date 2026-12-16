import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      refetchOnWindowFocus: false,
      // Don't retry client errors (404, 403...) or AI failures; retry other failures once.
      retry: (failureCount, error) => {
        if (error?.status >= 400 && error?.status < 600) return false;
        return failureCount < 1;
      },
    },
  },
});
