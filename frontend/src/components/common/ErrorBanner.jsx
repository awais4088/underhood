import { AlertCircle, RotateCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AiNotConfiguredBanner } from './AiNotConfiguredBanner';

const AI_NOT_CONFIGURED = 'ai_not_configured';

// Friendlier title and text for errors that need no technical detail, by the backend's `code`
// (or status 0: the request never reached the server).
const KNOWN_ERRORS = {
  ai_rate_limited: {
    title: 'The AI provider is busy',
    message: 'It is limiting how many requests it accepts. Wait a minute, then try again.',
  },
  ai_error: { title: "The AI didn't respond as expected" },
  network: { title: "Can't reach the server" },
};

function knownError(error) {
  if (error.status === 0) return KNOWN_ERRORS.network;
  return KNOWN_ERRORS[error.code] ?? null;
}

// Shows an API error. AI configuration errors get a dedicated explanation; AI failures, rate limits and
// network errors get a plain-language title (it replaces `title`, which describes the failed action).
export function ErrorBanner({ error, onRetry, title = 'Something went wrong' }) {
  if (!error) return null;
  if (error.code === AI_NOT_CONFIGURED) return <AiNotConfiguredBanner />;
  const known = knownError(error);

  return (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>{known?.title ?? title}</AlertTitle>
      <AlertDescription>
        <p>{known?.message ?? error.message}</p>
        {onRetry && (
          <Button variant="outline" size="sm" className="mt-2" onClick={onRetry}>
            <RotateCw /> Try again
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
