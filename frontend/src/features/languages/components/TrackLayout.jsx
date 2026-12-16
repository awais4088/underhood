import { Outlet, useParams } from 'react-router-dom';
import { useTheme } from '@/app/ThemeProvider';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { LoadingState } from '@/components/common/LoadingState';
import { NotFoundPage } from '@/components/layout/NotFoundPage';
import { trackThemeStyle } from '@/lib/trackTheme';
import { useLanguageSummary } from '../hooks';

// Wraps every page of a track: checks the language exists and sets its accent color variables
// (lib/trackTheme.js), so all track pages are styled from data rather than per language.
export function TrackLayout() {
  const { languageId } = useParams();
  const { theme } = useTheme();
  const languageQuery = useLanguageSummary(languageId);

  if (languageQuery.isPending) return <LoadingState />;
  if (languageQuery.isError)
    return <ErrorBanner error={languageQuery.error} onRetry={languageQuery.refetch} />;
  if (!languageQuery.data) return <NotFoundPage message={`There is no "${languageId}" track.`} />;

  return (
    <div style={trackThemeStyle(languageQuery.data.color, theme)}>
      <Outlet />
    </div>
  );
}
