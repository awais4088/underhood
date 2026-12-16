import { NotFoundPage } from '@/components/layout/NotFoundPage';
import { ErrorBanner } from './ErrorBanner';
import { LoadingState } from './LoadingState';

// Loading and error states for a React Query result.
// Renders nothing once data is ready, so the caller renders the data itself.
// `notFound` ({ message, backTo, backLabel }) turns a 404 into a not-found page instead of an error with a
// retry that can't help.
export function QueryState({ query, loadingLabel, isAiWork = false, aiHint, notFound }) {
  if (query.isPending && query.fetchStatus !== 'idle') {
    return <LoadingState label={loadingLabel} isAiWork={isAiWork} hint={aiHint} />;
  }
  if (query.isError && notFound && query.error?.status === 404) return <NotFoundPage {...notFound} />;
  if (query.isError) return <ErrorBanner error={query.error} onRetry={() => query.refetch()} />;
  return null;
}
