import { useEffect } from 'react';
import { Outlet, useMatch, useParams } from 'react-router-dom';
import { useTheme } from '@/app/ThemeProvider';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { LoadingState } from '@/components/common/LoadingState';
import { AppHeader } from '@/components/layout/AppHeader';
import { AppLayout } from '@/components/layout/AppLayout';
import { NotFoundPage } from '@/components/layout/NotFoundPage';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Kbd } from '@/components/ui/kbd';
import { MentorProvider } from '@/features/mentor/components/MentorProvider';
import { AiStatusBanner } from '@/features/system/components/AiStatusBanner';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { trackThemeStyle } from '@/lib/trackTheme';
import { SIDEBAR_OPEN_STORAGE_KEY } from '../constants';
import { useLanguage, useLanguageSummary } from '../hooks';
import { findTopicModule } from '../utils';
import { CurriculumTreeProvider } from './CurriculumTreeProvider';
import { TrackSidebar } from './TrackSidebar';

const SIDEBAR_STYLE = { '--sidebar-width': '18rem' };

// Wraps every page of a track: checks the language exists, sets its accent color variables
// (lib/trackTheme.js), and lays out the app header, the track sidebar and the mentor around the page,
// with the "AI isn't set up" notice on top when it applies.
export function TrackLayout() {
  const { languageId } = useParams();
  const currentTopicId = useMatch('/:languageId/topics/:topicId')?.params.topicId;
  const { theme } = useTheme();
  const languageQuery = useLanguageSummary(languageId);
  const { data: languageDetail } = useLanguage(languageQuery.data ? languageId : undefined);
  const [isSidebarOpen, setSidebarOpen] = useLocalStorage(SIDEBAR_OPEN_STORAGE_KEY, true);
  const color = languageQuery.data?.color;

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
  if (!languageQuery.data) {
    return (
      <AppLayout>
        <NotFoundPage message={`There is no "${languageId}" track.`} />
      </AppLayout>
    );
  }

  const currentModuleId = findTopicModule(languageDetail?.modules ?? [], currentTopicId)?.module.id;

  return (
    <div style={trackThemeStyle(languageQuery.data.color, theme)}>
      <SidebarProvider
        open={isSidebarOpen}
        onOpenChange={setSidebarOpen}
        style={SIDEBAR_STYLE}
        className="flex-col"
      >
        <CurriculumTreeProvider currentModuleId={currentModuleId}>
          <MentorProvider language={languageQuery.data} topicId={currentTopicId}>
            <AppHeader isTrackPage leading={<SidebarToggle />} />
            <div className="flex flex-1">
              <TrackSidebar languageId={languageId} currentTopicId={currentTopicId} />
              <SidebarInset className="min-w-0">
                <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-24 md:px-8">
                  <AiStatusBanner className="mb-6" />
                  <Outlet />
                </div>
              </SidebarInset>
            </div>
          </MentorProvider>
        </CurriculumTreeProvider>
      </SidebarProvider>
    </div>
  );
}

function SidebarToggle() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <SidebarTrigger className="size-8" aria-label="Show or hide the curriculum" />
      </TooltipTrigger>
      <TooltipContent>
        Show or hide the curriculum <Kbd>Ctrl</Kbd>
        <Kbd>B</Kbd>
      </TooltipContent>
    </Tooltip>
  );
}
