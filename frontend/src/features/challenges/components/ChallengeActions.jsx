import { Loader2, Play, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Run and Submit buttons. Submitting records the result of the latest run of the current code, so it is
// disabled (with the reason shown) until the tests ran on exactly this code.
export function ChallengeActions({
  isRunning,
  canSubmit,
  isInProgress,
  isSubmitting,
  onRun,
  onSubmit,
  statusText,
}) {
  const submitHint =
    isInProgress && !canSubmit && !isRunning ? 'Run the tests on your current code first.' : '';
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {(statusText || submitHint) && (
        <span className="mr-auto text-sm text-muted-foreground" id="challenge-submit-hint">
          {statusText || submitHint}
        </span>
      )}
      <Button variant="outline" onClick={onRun} disabled={isRunning}>
        {isRunning ? <Loader2 className="animate-spin" /> : <Play />} Run tests
      </Button>
      <Button
        onClick={onSubmit}
        disabled={!canSubmit || isSubmitting}
        aria-describedby={submitHint ? 'challenge-submit-hint' : undefined}
      >
        <Send /> Submit score
      </Button>
    </div>
  );
}
