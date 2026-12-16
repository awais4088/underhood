import { KeyRound } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export function AiNotConfiguredBanner() {
  return (
    <Alert>
      <KeyRound />
      <AlertTitle>The AI provider isn't set up yet</AlertTitle>
      <AlertDescription>
        <p>
          Lessons, assessments, coding challenges, interviews and the mentor need an AI model. Add an API key
          to <code className="font-mono">backend/.env</code> (for example{' '}
          <code className="font-mono">LLM_API_KEY=...</code>) and restart the backend. See{' '}
          <code className="font-mono">backend/.env.example</code> for providers.
        </p>
      </AlertDescription>
    </Alert>
  );
}
