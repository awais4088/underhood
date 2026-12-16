import { BookCheck, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { errorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';
import { useSetTopicLearned } from '../hooks';

// "Mark as read" / "Read ✓" toggle for a topic's lesson (API: learned). A failure shows next to it.
export function ReadToggle({ languageId, concept, size = 'sm', className }) {
  const setTopicLearned = useSetTopicLearned(languageId, concept.topic_id);
  const toggle = () => setTopicLearned.mutate(!concept.learned);

  return (
    <span className={cn('inline-flex flex-wrap items-center gap-2', className)}>
      {concept.learned ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size={size} onClick={toggle} disabled={setTopicLearned.isPending}>
              <Check className="text-success" aria-hidden /> Read
              <span className="sr-only">(click to undo)</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Click to undo</TooltipContent>
        </Tooltip>
      ) : (
        <Button variant="outline" size={size} onClick={toggle} disabled={setTopicLearned.isPending}>
          <BookCheck aria-hidden /> Mark as read
        </Button>
      )}
      {setTopicLearned.isError && (
        <span role="alert" className="text-sm text-destructive">
          Couldn't save. {errorMessage(setTopicLearned.error)}
        </span>
      )}
    </span>
  );
}
