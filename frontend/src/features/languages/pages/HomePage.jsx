import { ErrorBanner } from '@/components/common/ErrorBanner';
import { useCurrentUser } from '@/features/auth/hooks';
import { isTrackPath } from '@/features/auth/utils';
import { useCatalog } from '@/features/marketing/hooks';
import { HowItWorksStrip } from '@/features/onboarding/components/HowItWorksStrip';
import { HOW_IT_WORKS_DISMISSED_STORAGE_KEY } from '@/features/onboarding/constants';
import { AiStatusBanner } from '@/features/system/components/AiStatusBanner';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { getLastTrackPath } from '@/lib/storage';
import { HomeHero } from '../components/HomeHero';
import { HomeTrackGroups, HomeTrackGroupsSkeleton } from '../components/HomeTrackGroups';
import { ResumeCard } from '../components/ResumeCard';
import { useEnrolledTracks } from '../hooks';
import { hasAnyProgress } from '../utils';

// The signed-in home (/home): a hero with the greeting and real progress (or where to start), the slim AI
// notice when it applies, "Continue where you left off" (the last track page, from this browser or the
// server), the "How it works" strip until dismissed, and every track grouped into Languages and Skills.
export function HomePage() {
  const user = useCurrentUser();
  const languagesQuery = useEnrolledTracks();
  const { data: catalog } = useCatalog();
  const languages = languagesQuery.data;
  const [isGuideDismissed, setGuideDismissed] = useLocalStorage(HOW_IT_WORKS_DISMISSED_STORAGE_KEY, false);
  const serverPath = isTrackPath(user.last_path ?? '') ? user.last_path : null;
  const resumePath = getLastTrackPath(user.id) ?? serverPath;
  const isNewLearner = Boolean(languages) && !resumePath && !hasAnyProgress(languages);
  const handsOnCounts = Object.fromEntries((catalog ?? []).map((track) => [track.id, track.hands_on_count]));

  return (
    <>
      <HomeHero name={user.name} tracks={languages} isNewLearner={isNewLearner} />
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
        <AiStatusBanner slim />
        {languagesQuery.isPending && <HomeTrackGroupsSkeleton />}
        {languagesQuery.isError && (
          <ErrorBanner
            error={languagesQuery.error}
            title="Couldn't load your tracks"
            onRetry={languagesQuery.refetch}
          />
        )}
        {languages && (
          <>
            {resumePath && <ResumeCard path={resumePath} languages={languages} />}
            {!isGuideDismissed && languages.length > 0 && (
              <HowItWorksStrip language={languages[0]} onDismiss={() => setGuideDismissed(true)} />
            )}
            <HomeTrackGroups
              tracks={languages}
              otherTracks={languagesQuery.others}
              handsOnCounts={handsOnCounts}
            />
          </>
        )}
      </div>
    </>
  );
}
