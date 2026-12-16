import { MarketingFooter } from '@/features/marketing/components/MarketingFooter';
import { MarketingNav } from '@/features/marketing/components/MarketingNav';
import { LegalDocument } from './LegalDocument';

// The public site's bar and footer around a legal document.
export function LegalPageLayout({ document }) {
  return (
    <div className="min-h-svh">
      <MarketingNav showSectionLinks={false} />
      <main>
        <LegalDocument document={document} />
      </main>
      <MarketingFooter showSectionLinks={false} />
    </div>
  );
}
