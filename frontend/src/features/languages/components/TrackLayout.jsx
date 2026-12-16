import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useTheme } from '@/app/ThemeProvider';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { LoadingState } from '@/components/common/LoadingState';
import { AppLayout } from '@/components/layout/AppLayout';
import { NotFoundPage } from '@/components/layout/NotFoundPage';
import { useCurrentUser } from '@/features/auth/hooks';
import { LearningPathGate } from '@/features/paths/components/LearningPathGate';
import { trackThemeStyle } from '@/lib/trackTheme';
import { useLanguageSummary } from '../hooks';
import { isEnrolled } from '../utils';
import { TrackNotAddedScreen } from './TrackNotAddedScreen';
import { TrackShell } from './TrackShell';

// Wraps every page of a track: checks the track exists and is on the learner's list (else "Add this
// track"), sets its accent color variables (lib/trackTheme.js), builds the learner's personal path the
// first time (LearningPathGate), then lays out the header, sidebar and mentor around the page (TrackShell).
export function TrackLayout() {
  const { languageId } = useParams();
  const user = useCurrentUser();
  const { theme } = useTheme();
  const languageQuery = useLanguageSummary(languageId);
  const language = languageQuery.data;
  const color = language?.color;

  // Also set the accent on <body>, so content rendered in portals (the mobile sidebar, the mentor,
  // menus and tooltips) gets the track's colors too.
  useEffect(() => {
    if (!color) return undefined;
    const style = trackThemeStyle(color, theme);
    Object.entries(style).forEach(([name, value]) => document.body.style.setProperty(name, value));
    return () => Object.keys(style).forEach((name) => document.body.style.removeProperty(name));
  }, [color, theme]);

  if (languageQuery.isPending) {
    return (
      <AppLayout>
        <LoadingState />
      </AppLayout>
    );
  }
  if (languageQuery.isError) {
    return (
      <AppLayout>
        <ErrorBanner error={languageQuery.error} onRetry={languageQuery.refetch} />
      </AppLayout>
    );
  }
  if (!language) {
    return (
      <AppLayout>
        <NotFoundPage message={`There is no "${languageId}" track.`} />
      </AppLayout>
    );
  }

  return (
    <div style={trackThemeStyle(color, theme)}>
      {isEnrolled(language, user) ? (
        <LearningPathGate key={languageId} language={language}>
          <TrackShell language={language} />
        </LearningPathGate>
      ) : (
        <TrackNotAddedScreen language={language} />
      )}
    </div>
  );
}
