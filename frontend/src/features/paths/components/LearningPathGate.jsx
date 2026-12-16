import { LoadingState } from '@/components/common/LoadingState';
import { AppHeader } from '@/components/layout/AppHeader';
import { PATH_STATE } from '../constants';
import { useLearningPathGate } from '../hooks';
import { BuildingPathScreen } from './BuildingPathScreen';

// Opening a track: a learner without a path for it yet sees "Building your learning path" while the AI
// builds it, then the track (`children`). Internal users, learners whose path exists and any failed check
// go straight to the track. Key it by the track id, so each track builds once.
export function LearningPathGate({ language, children }) {
  const { state, error, retry } = useLearningPathGate(language.id);

  if (state === PATH_STATE.LOADING) {
    return (
      <div className="min-h-svh">
        <AppHeader isTrackPage />
        <div className="mx-auto max-w-6xl px-4 pt-8 md:px-8">
          <LoadingState label="Loading your learning path…" />
        </div>
      </div>
    );
  }
  if (state === PATH_STATE.BUILDING || state === PATH_STATE.BUILD_FAILED) {
    return (
      <BuildingPathScreen
        language={language}
        error={state === PATH_STATE.BUILD_FAILED ? error : null}
        onRetry={retry}
      />
    );
  }
  return children;
}
