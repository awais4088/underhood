import { AlertCircle, RotateCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AiNotConfiguredBanner } from './AiNotConfiguredBanner';

const AI_NOT_CONFIGURED = 'ai_not_configured';

// Shows an API error. AI configuration errors get a dedicated explanation.
export function ErrorBanner({ error, onRetry, title = 'Something went wrong' }) {
  if (!error) return null;
  if (error.code === AI_NOT_CONFIGURED) return <AiNotConfiguredBanner />;

  return (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <p>{error.message}</p>
        {onRetry && (
          <Button variant="outline" size="sm" className="mt-2" onClick={onRetry}>
            <RotateCw /> Try again
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
