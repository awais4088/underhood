import { AiNotConfiguredBanner } from '@/components/common/AiNotConfiguredBanner';
import { useAiStatus } from '../hooks';

// Up-front notice under the app header when the backend has no AI provider, before any AI action fails.
export function AiStatusBanner({ className }) {
  const { isAiMissing } = useAiStatus();
  if (!isAiMissing) return null;
  return <AiNotConfiguredBanner className={className} />;
}
