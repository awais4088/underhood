import { cn } from '@/lib/utils';

// "Step 2 of 4" with one bar per step.
export function OnboardingProgress({ current, total }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-muted-foreground tabular-nums">
        Step {current} of {total}
      </p>
      <div className="flex gap-1.5" aria-hidden>
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-1.5 flex-1 rounded-full bg-muted transition-colors',
              index < current && 'bg-brand',
            )}
          />
        ))}
      </div>
    </div>
  );
}
