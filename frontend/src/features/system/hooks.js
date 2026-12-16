import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { systemApi } from './api';

// Whether the backend has an AI provider. Until the answer arrives (or if the check fails) AI actions
// stay enabled, so a slow or failed health check never blocks anything; the action's own error explains.
export function useAiStatus() {
  const healthQuery = useQuery({
    queryKey: queryKeys.health,
    queryFn: ({ signal }) => systemApi.health({ signal }),
    staleTime: 5 * 60 * 1000,
  });
  const isAiMissing = healthQuery.data?.ai_configured === false;
  return { isAiReady: !isAiMissing, isAiMissing, model: healthQuery.data?.ai_model ?? null };
}
