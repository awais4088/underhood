import { EarlyAccessBand } from '../components/EarlyAccessBand';
import { FaqSection } from '../components/FaqSection';
import { FeaturesSection } from '../components/FeaturesSection';
import { HeroSection } from '../components/HeroSection';
import { HowItWorksSection } from '../components/HowItWorksSection';
import { MarketingFooter } from '../components/MarketingFooter';
import { MarketingNav } from '../components/MarketingNav';
import { PersonalPathSection } from '../components/PersonalPathSection';
import { TracksSection } from '../components/TracksSection';
import { useCatalog } from '../hooks';

// The public website at "/": what Underhood is, the personal path, how it works, the tracks, and "Start free".
export function LandingPage() {
  const catalogQuery = useCatalog();
  const tracks = catalogQuery.data;

  return (
    <div className="min-h-svh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <MarketingNav />
      <main id="main">
        <HeroSection tracks={tracks} />
        <PersonalPathSection tracks={tracks} />
        <HowItWorksSection />
        <TracksSection catalogQuery={catalogQuery} />
        <FeaturesSection />
        <EarlyAccessBand />
        <FaqSection tracks={tracks} />
      </main>
      <MarketingFooter />
    </div>
  );
}
