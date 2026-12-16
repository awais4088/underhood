import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { ConceptScoreBadges } from '@/features/evaluation/components/ConceptScoreBadges';
import { MasteryStatusBadge } from '@/features/evaluation/components/MasteryStatusBadge';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

// One topic in the roadmap with its mastery status and the three category scores.
export function RoadmapTopicRow({ languageId, concept }) {
  return (
    <li>
      <Link
        to={routes.topic(languageId, concept.topic_id)}
        className={cn(
          'flex flex-wrap items-center justify-between gap-3 rounded-md px-3 py-2 hover:bg-accent focus-visible:bg-accent',
          !concept.unlocked && 'text-muted-foreground',
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {!concept.unlocked && (
            <>
              <Lock className="size-4 shrink-0" aria-hidden />
              <span className="sr-only">Locked:</span>
            </>
          )}
          <span className="truncate">{concept.title}</span>
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          <MasteryStatusBadge status={concept.status} />
          <ConceptScoreBadges languageId={languageId} concept={concept} />
        </span>
      </Link>
    </li>
  );
}
