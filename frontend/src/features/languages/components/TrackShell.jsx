import { Outlet, useMatch } from 'react-router-dom';
import { Kbd } from '@/components/ui/kbd';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { AppHeader } from '@/components/layout/AppHeader';
import { MentorProvider } from '@/features/mentor/components/MentorProvider';
import { AiStatusBanner } from '@/features/system/components/AiStatusBanner';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { SIDEBAR_OPEN_STORAGE_KEY } from '../constants';
import { useLanguage } from '../hooks';
import { findTopicModule } from '../utils';
import { CurriculumTreeProvider } from './CurriculumTreeProvider';
import { TrackNotAddedScreen } from './TrackNotAddedScreen';
import { TrackSidebar } from './TrackSidebar';

const SIDEBAR_STYLE = { '--sidebar-width': '18rem' };

// The frame of a track's pages: the app header with the sidebar toggle, the track sidebar (curriculum),
// the mentor, the "AI isn't set up" notice and the page. `language` is the track's summary from the list.
export function TrackShell({ language }) {
  const currentTopicId = useMatch('/:languageId/topics/:topicId')?.params.topicId;
  const { data: languageDetail, error } = useLanguage(language.id);
  const [isSidebarOpen, setSidebarOpen] = useLocalStorage(SIDEBAR_OPEN_STORAGE_KEY, true);

  // The track list was out of date: the server says this track isn't on the learner's list.
  if (error?.code === 'track_not_added') return <TrackNotAddedScreen language={language} />;

  const currentModuleId = findTopicModule(languageDetail?.modules ?? [], currentTopicId)?.module.id;

  return (
    <SidebarProvider
      open={isSidebarOpen}
      onOpenChange={setSidebarOpen}
      style={SIDEBAR_STYLE}
      className="flex-col"
    >
      <CurriculumTreeProvider currentModuleId={currentModuleId}>
        <MentorProvider language={language} topicId={currentTopicId}>
          <AppHeader isTrackPage leading={<SidebarToggle />} />
          <div className="flex flex-1">
            <TrackSidebar languageId={language.id} currentTopicId={currentTopicId} />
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
