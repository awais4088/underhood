import { Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

// One step of "Building your profile": it slides in when revealed, shows a spinner while its work runs
// and a check that pops in when it's done. Hidden steps keep their space, so nothing jumps.
export function BuildingProfileStep({ label, detail, status }) {
  const isHidden = status === 'hidden';
  const isDone = status === 'done';

  return (
    <li
      aria-hidden={isHidden || undefined}
      className={cn(
        'flex items-start gap-4 rounded-2xl p-4 ring-1 transition-all duration-500',
        isHidden ? 'opacity-0 motion-safe:translate-y-3' : 'opacity-100',
        isDone ? 'bg-white/8 ring-white/15' : 'bg-white/4 ring-white/10',
      )}
    >
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-full transition-colors duration-300',
          isDone ? 'bg-brand text-brand-foreground shadow-[0_0_24px_-4px_var(--brand)]' : 'bg-white/10',
        )}
      >
        {isDone ? (
          <Check
            className="size-4.5 motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-300"
            strokeWidth={3}
            aria-hidden
          />
        ) : (
          <Loader2 className="size-4 text-slate-300 motion-safe:animate-spin" aria-hidden />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">
          {label}
          <span className="sr-only">{isDone ? ': done' : ': working on it'}</span>
        </span>
        {!isHidden && detail && <span className="block text-sm text-slate-300">{detail}</span>}
      </span>
    </li>
  );
}
