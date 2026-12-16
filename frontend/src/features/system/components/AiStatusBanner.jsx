import { AiNotConfiguredBanner } from '@/components/common/AiNotConfiguredBanner';
import { AiNotConfiguredNotice } from '@/components/common/AiNotConfiguredNotice';
import { useAiStatus } from '../hooks';

// Up-front notice under the app header when the backend has no AI provider, before any AI action fails.
// `slim` shows the one-line form (Home).
export function AiStatusBanner({ className, slim = false }) {
  const { isAiMissing } = useAiStatus();
  if (!isAiMissing) return null;
  if (slim) return <AiNotConfiguredNotice className={className} />;
  return <AiNotConfiguredBanner className={className} />;
}
