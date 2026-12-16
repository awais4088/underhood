import { ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

// "What this topic covers", collapsed to one line until opened.
export function SubtopicList({ subtopics }) {
  if (!subtopics?.length) return null;
  return (
    <Collapsible className="group/subtopics">
      <CollapsibleTrigger className="flex items-center gap-1 rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground">
        What this topic covers ({subtopics.length})
        <ChevronDown
          className="size-4 transition-transform group-data-[state=open]/subtopics:rotate-180"
          aria-hidden
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="mt-2 max-w-3xl list-inside list-disc space-y-1 text-sm text-muted-foreground">
          {subtopics.map((subtopic) => (
            <li key={subtopic}>{subtopic}</li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}
