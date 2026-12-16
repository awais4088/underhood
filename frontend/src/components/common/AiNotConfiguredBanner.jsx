import { KeyRound } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

// Explains that no AI provider is configured and how to add one. Shown at the top of every page when the
// health check says so (AiStatusBanner), and in place of a request that failed for that reason.
export function AiNotConfiguredBanner({ className }) {
  return (
    <Alert className={cn('border-warning/40 bg-warning/5', className)}>
      <KeyRound className="text-warning" />
      <AlertTitle>AI isn't set up</AlertTitle>
      <AlertDescription>
        <p>
          New lessons, quizzes, practice, interviews and the mentor need the AI, so those buttons are off. Add{' '}
          <code className="font-mono">LLM_API_KEY</code> to <code className="font-mono">backend/.env</code>,
          then restart the backend (<code className="font-mono">make restart s=backend</code>).
        </p>
      </AlertDescription>
    </Alert>
  );
}
