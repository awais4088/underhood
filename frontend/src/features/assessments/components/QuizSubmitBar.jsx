import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AiButton } from '@/features/system/components/AiButton';

// Sticky bar at the bottom of a quiz: how many questions are answered, a jump to the first unanswered
// one, and the submit button.
export function QuizSubmitBar({ answeredCount, questionCount, isSubmitting, onGoToUnanswered }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur max-sm:pr-20 md:mx-0 md:rounded-t-lg md:border-x">
      <p className="text-sm" aria-live="polite">
        <span className="font-medium tabular-nums">
          {answeredCount} of {questionCount}
        </span>{' '}
        answered
      </p>
      <div className="flex flex-wrap gap-2">
        {onGoToUnanswered && (
          <Button type="button" variant="ghost" onClick={onGoToUnanswered}>
            Go to first unanswered
          </Button>
        )}
        <AiButton type="submit" disabled={isSubmitting}>
          <Send aria-hidden /> Submit quiz
        </AiButton>
      </div>
    </div>
  );
}
