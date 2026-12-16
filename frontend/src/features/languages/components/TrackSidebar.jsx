import { ErrorBanner } from '@/components/common/ErrorBanner';
import {
  Sidebar,
  SidebarContent,
  SidebarMenuSkeleton,
  SidebarRail,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import { unitLabels } from '@/features/paths/utils';
import { useLanguage } from '../hooks';
import { CurriculumTree } from './CurriculumTree';
import { TrackSidebarHeader } from './TrackSidebarHeader';
import { TrackSidebarNav } from './TrackSidebarNav';

// Left sidebar of every track page: track and progress, track pages, and the curriculum tree.
// Below the app header on desktop (collapsible), an off-canvas sheet on mobile.
export function TrackSidebar({ languageId, currentTopicId }) {
  const languageQuery = useLanguage(languageId);
  const language = languageQuery.data;

  return (
    <Sidebar aria-label="Track navigation" className="top-14 h-[calc(100svh-3.5rem)]">
      {language && <TrackSidebarHeader language={language} />}
      <SidebarContent className="gap-0">
        <TrackSidebarNav languageId={languageId} />
        <SidebarSeparator />
        {languageQuery.isPending &&
          Array.from({ length: 8 }, (_, index) => <SidebarMenuSkeleton key={index} className="mx-2" />)}
        {languageQuery.isError && (
          <div className="p-2">
            <ErrorBanner error={languageQuery.error} onRetry={() => languageQuery.refetch()} />
          </div>
        )}
        {language && (
          <CurriculumTree
            languageId={languageId}
            modules={language.modules}
            currentTopicId={currentTopicId}
            unit={unitLabels(language)}
          />
        )}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
