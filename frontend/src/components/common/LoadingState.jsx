import { Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

// Placeholder while data loads. With `isAiWork`, explains that AI generation is slow.
export function LoadingState({ label = 'Loading…', isAiWork = false, lines = 3 }) {
  if (isAiWork) return <AiWorkingNotice label={label} />;
  return (
    <div className="space-y-3" role="status" aria-label={label}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className="h-6 w-full" />
      ))}
    </div>
  );
}

export function AiWorkingNotice({ label }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-lg border border-dashed p-4 text-sm">
      <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-track-ink" />
      <div>
        <p className="font-medium">{label}</p>
        <p className="text-muted-foreground">The AI is working on it. This usually takes 10 to 60 seconds.</p>
      </div>
    </div>
  );
}
