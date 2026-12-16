import { QueryState } from '@/components/common/QueryState';
import { useCurrentUser } from '@/features/auth/hooks';
import { isTrackPath } from '@/features/auth/utils';
import { HowItWorksPanel } from '@/features/onboarding/components/HowItWorksPanel';
import { HOW_IT_WORKS_DISMISSED_STORAGE_KEY } from '@/features/onboarding/constants';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { getLastTrackPath } from '@/lib/storage';
import { HomeGreeting } from '../components/HomeGreeting';
import { LanguageCard } from '../components/LanguageCard';
import { ResumeCard } from '../components/ResumeCard';
import { useLanguages } from '../hooks';
import { groupTracksByKind } from '../utils';

// The signed-in home (/home): a greeting, "Continue where you left off" (the last track page, from this
// browser or the server), the "How it works" guide until dismissed, and one card per track grouped into
// Languages and Skills.
export function HomePage() {
  const user = useCurrentUser();
  const languagesQuery = useLanguages();
  const languages = languagesQuery.data;
  const [isGuideDismissed, setGuideDismissed] = useLocalStorage(HOW_IT_WORKS_DISMISSED_STORAGE_KEY, false);
  const serverPath = isTrackPath(user.last_path ?? '') ? user.last_path : null;
  const resumePath = getLastTrackPath(user.id) ?? serverPath;

  return (
    <div className="space-y-8">
      <HomeGreeting name={user.name} isReturning={Boolean(resumePath)} />
      <QueryState query={languagesQuery} loadingLabel="Loading tracks…" />
      {languages && (
        <>
          {resumePath && <ResumeCard path={resumePath} languages={languages} />}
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
        </>
      )}
    </div>
  );
}
