import { LegalPageLayout } from '../components/LegalPageLayout';
import { PRIVACY_POLICY } from '../content';

export function PrivacyPage() {
  return <LegalPageLayout document={PRIVACY_POLICY} />;
}
