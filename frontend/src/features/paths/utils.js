// Pure helpers for personal learning paths. Unit-tested in utils.test.js.
import { PATH_KIND, PATH_NOT_BUILT, PATH_STATE, UNIT_LABELS } from './constants';

// Only learners with a profile get personal paths; the team (internal users) keeps the full curriculum.
export const shouldLoadLearningPath = (user) =>
  Boolean(user) && !user.is_internal && user.onboarded !== false;

// What opening a track waits for, from the path query and the build mutation (React Query results):
// - not a learner with a profile: READY at once (nothing to load);
// - checking: LOADING;
// - 404 path_not_built: BUILDING while POST builds it, BUILD_FAILED if that failed;
// - anything else (a path, the full track, or a failed check): READY, the track's own view decides.
// A build that succeeded but still reads as not built moves on (READY) instead of looping.
export function learningPathState({ shouldLoad, pathQuery, buildMutation }) {
  if (!shouldLoad) return PATH_STATE.READY;
  if (pathQuery.isPending && pathQuery.fetchStatus !== 'idle') return PATH_STATE.LOADING;
  if (pathQuery.error?.code === PATH_NOT_BUILT) {
    if (buildMutation.isError) return PATH_STATE.BUILD_FAILED;
    if (buildMutation.isSuccess) return PATH_STATE.READY;
    return PATH_STATE.BUILDING;
  }
  return PATH_STATE.READY;
}

// The track view (GET /api/languages/{id}) of a learner with a personal path: its modules are stages.
export const isPersonalPath = (language) => language?.path?.kind === PATH_KIND.PERSONAL;

// "Stage" or "Module", for the groups of topics of a track view.
export const unitLabels = (language) => (isPersonalPath(language) ? UNIT_LABELS.stage : UNIT_LABELS.module);

// The next of `count` rotating messages, wrapping around.
export const nextMessageIndex = (index, count) => (index + 1) % count;
