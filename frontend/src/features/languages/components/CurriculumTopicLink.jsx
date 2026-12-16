import { Link } from 'react-router-dom';
import { SidebarMenuSubButton, SidebarMenuSubItem, useSidebar } from '@/components/ui/sidebar';
import { MasteryStatusIcon } from '@/features/evaluation/components/MasteryStatusIcon';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

// One topic in the curriculum tree: status icon and title. The current topic is highlighted. Every topic
// links to its lesson; the icon shows a small lock while the topic's quiz is locked.
export function CurriculumTopicLink({ languageId, concept, isCurrent }) {
  const { isMobile, setOpenMobile } = useSidebar();
  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton
        asChild
        isActive={isCurrent}
        className={cn(
          'h-auto items-start py-1.5 leading-snug',
          isCurrent && 'font-medium shadow-[inset_2px_0_0_var(--track)]',
        )}
      >
        <Link
          to={routes.topic(languageId, concept.topic_id)}
          aria-current={isCurrent ? 'page' : undefined}
          data-current-topic={isCurrent || undefined}
          onClick={() => isMobile && setOpenMobile(false)}
        >
          <MasteryStatusIcon concept={concept} className="mt-px" />
          <div className="line-clamp-2 min-w-0">{concept.title}</div>
        </Link>
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  );
}
