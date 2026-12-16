import { Loader2, Play, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Run and Submit buttons. Submitting records the result of the latest run of the current code.
export function ChallengeActions({ isRunning, canSubmit, isSubmitting, onRun, onSubmit, statusText }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {statusText && <span className="mr-auto text-sm text-muted-foreground">{statusText}</span>}
      <Button variant="outline" onClick={onRun} disabled={isRunning}>
        {isRunning ? <Loader2 className="animate-spin" /> : <Play />} Run tests
      </Button>
      <Button onClick={onSubmit} disabled={!canSubmit || isSubmitting}>
        <Send /> Submit result
      </Button>
    </div>
  );
}
