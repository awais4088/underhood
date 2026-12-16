import { KeyRound } from 'lucide-react';
import { cn } from '@/lib/utils';

// The slim, one-line form of AiNotConfiguredBanner for Home: the same facts, in a small amber strip
// (amber is reserved for this notice).
export function AiNotConfiguredNotice({ className }) {
  return (
    <p
      role="status"
      className={cn(
        'flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/5 px-3.5 py-2.5 text-sm',
        className,
      )}
    >
      <KeyRound className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      <span>
        <span className="font-medium">AI isn't set up.</span>{' '}
        <span className="text-muted-foreground">
          Lessons, quizzes, interviews and the mentor are off until you add{' '}
          <code className="font-mono text-foreground">LLM_API_KEY</code> to{' '}
          <code className="font-mono text-foreground">backend/.env</code> and restart the backend.
        </span>
      </span>
    </p>
  );
}
