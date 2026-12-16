import { QueryState } from '@/components/common/QueryState';
import { PageHeader } from '@/components/layout/PageHeader';
import { HowItWorksPanel } from '@/features/onboarding/components/HowItWorksPanel';
import { HOW_IT_WORKS_DISMISSED_STORAGE_KEY } from '@/features/onboarding/constants';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { LanguageCard } from '../components/LanguageCard';
import { useLanguages } from '../hooks';
import { groupTracksByKind } from '../utils';

// Home: what Underhood is (the guide on a first visit) and one card per track, grouped into Languages and
// Skills.
export function DashboardPage() {
  const languagesQuery = useLanguages();
  const languages = languagesQuery.data;
  const [isGuideDismissed, setGuideDismissed] = useLocalStorage(HOW_IT_WORKS_DISMISSED_STORAGE_KEY, false);

  return (
    <>
      <PageHeader
        title="Learn a language or an engineering skill from the inside out, then prove it in an interview."
        description="Each track is a complete course, scored on its own: programming languages, and skills such as infrastructure or databases."
      />
      <QueryState query={languagesQuery} loadingLabel="Loading tracks…" />
      {languages && (
        <div className="space-y-8">
          {!isGuideDismissed && languages.length > 0 && (
            <HowItWorksPanel languages={languages} onDismiss={() => setGuideDismissed(true)} />
          )}
          {groupTracksByKind(languages).map((group) => (
            <section key={group.kind} aria-labelledby={`tracks-${group.kind}`} className="space-y-3">
              <h2 id={`tracks-${group.kind}`} className="text-lg font-semibold">
                {group.label}
              </h2>
              <div className="grid gap-6 md:grid-cols-2">
                {group.tracks.map((language) => (
                  <LanguageCard key={language.id} language={language} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
