import { ErrorBanner } from './ErrorBanner';
import { LoadingState } from './LoadingState';

// Loading and error states for a React Query result.
// Renders nothing once data is ready, so the caller renders the data itself.
export function QueryState({ query, loadingLabel, isAiWork = false }) {
  if (query.isPending && query.fetchStatus !== 'idle') {
    return <LoadingState label={loadingLabel} isAiWork={isAiWork} />;
  }
  if (query.isError) return <ErrorBanner error={query.error} onRetry={() => query.refetch()} />;
  return null;
}
