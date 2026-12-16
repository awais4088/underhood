import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

// After this many seconds the AI notice adds that the provider may be busy.
const SLOW_AI_SECONDS = 20;

// Placeholder while data loads. With `isAiWork`, explains that AI generation is slow (`hint` replaces the
// default expected time).
export function LoadingState({ label = 'Loading…', isAiWork = false, hint, lines = 3 }) {
  if (isAiWork) return <AiWorkingNotice label={label} hint={hint} />;
  return (
    <div className="space-y-3" role="status" aria-label={label}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className="h-6 w-full" />
      ))}
    </div>
  );
}

// The one pattern for "the AI is working": what it is doing, how long it usually takes and a seconds
// counter. After SLOW_AI_SECONDS it says the provider may be busy (the backend keeps retrying).
export function AiWorkingNotice({ label, hint = 'Usually 10–60 s.' }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((current) => current + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex items-start gap-3 rounded-lg border border-dashed p-4 text-sm">
      <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-track-ink" aria-hidden />
      <div className="min-w-0 flex-1" role="status">
        <p className="font-medium">{label}</p>
        <p className="text-muted-foreground">
          {seconds >= SLOW_AI_SECONDS
            ? "Still working. The AI provider may be busy; we'll keep retrying for a little longer."
            : hint}
        </p>
      </div>
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums" aria-hidden>
        {seconds} s
      </span>
    </div>
  );
}
