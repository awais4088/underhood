import { ChevronRight, Lock } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { SidebarMenuButton, SidebarMenuItem, SidebarMenuSub } from '@/components/ui/sidebar';
import { moduleAnchorId } from '../utils';
import { CurriculumTopicLink } from './CurriculumTopicLink';

// A module of the curriculum tree: number, title, passed/total topics and a lock when it isn't open
// yet. Expands to its topics (only the matching ones while searching).
export function CurriculumModule({
  languageId,
  module,
  position,
  topics,
  isOpen,
  onOpenChange,
  currentTopicId,
}) {
  const passedCount = module.topics.filter((topic) => topic.assessment_passed).length;
  return (
    <Collapsible asChild open={isOpen} onOpenChange={onOpenChange}>
      <SidebarMenuItem id={moduleAnchorId(module.id)} className="group/collapsible scroll-mt-2">
        <CollapsibleTrigger asChild>
          <SidebarMenuButton className="h-auto items-start py-1.5 leading-snug">
            <span className="w-5 shrink-0 text-xs leading-5 text-sidebar-foreground/60 tabular-nums">
              {position}
            </span>
            <span className="flex-1 font-medium">
              {!module.unlocked && (
                <>
                  <Lock
                    className="mr-1 inline size-3.5 align-[-2px] text-sidebar-foreground/60"
                    aria-hidden
                  />
                  <span className="sr-only">Locked module:</span>
                </>
              )}
              {module.title}
            </span>
            <span className="shrink-0 text-xs leading-5 text-sidebar-foreground/60 tabular-nums">
              {passedCount}/{module.topics.length}
              <span className="sr-only"> topics passed</span>
            </span>
            <ChevronRight
              className="mt-0.5 size-4 shrink-0 text-sidebar-foreground/60 transition-transform group-data-[state=open]/collapsible:rotate-90"
              aria-hidden
            />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub className="mr-0 pr-0">
            {topics.map((concept) => (
              <CurriculumTopicLink
                key={concept.topic_id}
                languageId={languageId}
                concept={concept}
                isCurrent={concept.topic_id === currentTopicId}
              />
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}
