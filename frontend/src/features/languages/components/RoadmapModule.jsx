import { Lock } from 'lucide-react';
import { AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { moduleAnchorId, moduleCategoryLabel } from '../utils';
import { RoadmapTopicRow } from './RoadmapTopicRow';

// One module of the roadmap. Locked modules list the modules they require.
export function RoadmapModule({ languageId, module, position, onShowModule }) {
  return (
    <AccordionItem value={module.id} id={moduleAnchorId(module.id)} className="scroll-mt-20">
      <AccordionTrigger>
        <span className="flex flex-1 flex-wrap items-center justify-between gap-2 pr-2">
          <span className="flex items-center gap-2">
            <span className="text-muted-foreground tabular-nums">{position}.</span>
            {!module.unlocked && (
              <>
                <Lock className="size-4 text-muted-foreground" aria-hidden />
                <span className="sr-only">Locked module:</span>
              </>
            )}
            {module.title}
          </span>
          <span className="flex items-center gap-2">
            <Badge variant="outline">{moduleCategoryLabel(module.category)}</Badge>
            <span className="text-xs text-muted-foreground tabular-nums">
              {module.completed_topics}/{module.topics.length}
            </span>
          </span>
        </span>
      </AccordionTrigger>
      <AccordionContent>
        <p className="mb-2 px-3 text-sm text-muted-foreground">{module.description}</p>
        {!module.unlocked && module.prerequisites.length > 0 && (
          <p className="mb-2 px-3 text-sm">
            <span className="text-muted-foreground">Requires: </span>
            {module.prerequisites.map((prerequisite, index) => (
              <span key={prerequisite.id}>
                {index > 0 && ', '}
                <button
                  type="button"
                  className="text-track-ink underline-offset-2 hover:underline"
                  onClick={() => onShowModule(prerequisite.id)}
                >
                  {prerequisite.title}
                </button>
              </span>
            ))}
          </p>
        )}
        <ul className="space-y-0.5">
          {module.topics.map((concept) => (
            <RoadmapTopicRow key={concept.topic_id} languageId={languageId} concept={concept} />
          ))}
        </ul>
      </AccordionContent>
    </AccordionItem>
  );
}
