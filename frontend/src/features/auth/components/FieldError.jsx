import { CircleAlert } from 'lucide-react';

// The inline error under a field: neutral foreground with an alert icon (errors are never red).
export function FieldError({ id, error }) {
  if (!error) return null;
  return (
    <p id={id} className="flex items-center gap-1.5 text-sm font-medium text-foreground">
      <CircleAlert className="size-4 shrink-0" aria-hidden /> {error}
    </p>
  );
}
