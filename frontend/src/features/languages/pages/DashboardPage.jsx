import { QueryState } from '@/components/common/QueryState';
import { PageHeader } from '@/components/layout/PageHeader';
import { HowItWorksPanel } from '@/features/onboarding/components/HowItWorksPanel';
import { HOW_IT_WORKS_DISMISSED_STORAGE_KEY } from '@/features/onboarding/constants';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { LanguageCard } from '../components/LanguageCard';
import { useLanguages } from '../hooks';

// Home: what Underhood is (the guide on a first visit) and one card per track.
export function DashboardPage() {
  const languagesQuery = useLanguages();
  const languages = languagesQuery.data;
  const [isGuideDismissed, setGuideDismissed] = useLocalStorage(HOW_IT_WORKS_DISMISSED_STORAGE_KEY, false);

  return (
    <>
      <PageHeader
        title="Learn a language from the inside out, then prove it in an interview."
        description="Each track is a complete course, scored on its own."
      />
      <QueryState query={languagesQuery} loadingLabel="Loading tracks…" />
      {languages && (
        <div className="space-y-8">
          {!isGuideDismissed && languages.length > 0 && (
            <HowItWorksPanel languages={languages} onDismiss={() => setGuideDismissed(true)} />
          )}
          <section aria-label="Tracks" className="grid gap-6 md:grid-cols-2">
            {languages.map((language) => (
              <LanguageCard key={language.id} language={language} />
            ))}
          </section>
        </div>
      )}
    </>
  );
}
