import { LegalPageLayout } from '../components/LegalPageLayout';
import { TERMS_OF_SERVICE } from '../content';

export function TermsPage() {
  return <LegalPageLayout document={TERMS_OF_SERVICE} />;
}
