import { AlertCircle, ArrowLeft, RefreshCw, RotateCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DEFAULT_ERROR_TITLE, describeError, ERROR_ACTIONS } from '@/lib/errors';
import { AiNotConfiguredBanner } from './AiNotConfiguredBanner';

// Shows an error in plain words with one action (lib/errors.js picks the title, text and action).
// `title` names the failed action ("Couldn't start the quiz"); AI and connection failures replace it with
// their own. "Try again" shows for failures worth retrying when `onRetry` is given (otherwise the button
// that started the action is the retry); a conflict offers "Reload page", a missing record "Go back".
export function ErrorBanner({ error, onRetry, title = DEFAULT_ERROR_TITLE }) {
  if (!error) return null;
  if (error.code === 'ai_not_configured') return <AiNotConfiguredBanner />;
  const described = describeError(error, title);

  return (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>{described.title}</AlertTitle>
      <AlertDescription>
        <p>{described.message}</p>
        <ErrorAction action={described.action} onRetry={onRetry} />
      </AlertDescription>
    </Alert>
  );
}

function ErrorAction({ action, onRetry }) {
  if (action === ERROR_ACTIONS.RETRY && onRetry) {
    return (
      <Button variant="outline" size="sm" className="mt-2" onClick={onRetry}>
        <RotateCw aria-hidden /> Try again
      </Button>
    );
  }
  if (action === ERROR_ACTIONS.RELOAD) {
    return (
      <Button variant="outline" size="sm" className="mt-2" onClick={() => window.location.reload()}>
        <RefreshCw aria-hidden /> Reload page
      </Button>
    );
  }
  if (action === ERROR_ACTIONS.BACK) {
    return (
      <Button variant="outline" size="sm" className="mt-2" onClick={() => window.history.back()}>
        <ArrowLeft aria-hidden /> Go back
      </Button>
    );
  }
  return null;
}
