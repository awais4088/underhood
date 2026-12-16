import { ChevronRight, Lock } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { SidebarMenuButton, SidebarMenuItem, SidebarMenuSub } from '@/components/ui/sidebar';
import { moduleAnchorId, moduleUnlockHint } from '../utils';
import { CurriculumTopicLink } from './CurriculumTopicLink';

// A module of the curriculum tree: number, title, complete/total topics and a small lock while its
// quizzes are locked (its lessons are open). Expands to what unlocks it and its topics (only the matching
// ones while searching).
export function CurriculumModule({
  languageId,
  module,
  position,
  topics,
  isOpen,
  onOpenChange,
  currentTopicId,
}) {
  const completeCount = module.topics.filter((topic) => topic.assessment_passed).length;
  const unlockHint = module.unlocked ? null : moduleUnlockHint(module);
  return (
    <Collapsible asChild open={isOpen} onOpenChange={onOpenChange}>
      <SidebarMenuItem id={moduleAnchorId(module.id)} className="group/collapsible scroll-mt-2">
        <CollapsibleTrigger asChild>
          <SidebarMenuButton
            className="h-auto items-start py-1.5 leading-snug"
            title={unlockHint ?? undefined}
          >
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
                  <span className="sr-only">Quizzes locked:</span>
                </>
              )}
              {module.title}
            </span>
            <span className="shrink-0 text-xs leading-5 text-sidebar-foreground/60 tabular-nums">
              {completeCount}/{module.topics.length}
              <span className="sr-only"> topics complete</span>
            </span>
            <ChevronRight
              className="mt-0.5 size-4 shrink-0 text-sidebar-foreground/60 transition-transform group-data-[state=open]/collapsible:rotate-90"
              aria-hidden
            />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          {unlockHint && (
            <p className="mt-1 ml-7 px-2 text-xs leading-snug text-sidebar-foreground/70">{unlockHint}</p>
          )}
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
