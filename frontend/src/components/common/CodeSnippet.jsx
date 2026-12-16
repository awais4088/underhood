import { cn } from '@/lib/utils';

// Read-only code, e.g. in an assessment question.
export function CodeSnippet({ code, className }) {
  if (!code) return null;
  return (
    <pre className={cn('overflow-x-auto rounded-md bg-muted p-3 font-mono text-sm', className)}>
      <code>{code}</code>
    </pre>
  );
}
