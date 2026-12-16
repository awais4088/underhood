import { LogoMark } from '@/components/brand/LogoMark';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { useLanguages } from '@/features/languages/hooks';
import { BUILDING_PROFILE_STEPS, PROFILE_QUESTIONS } from '../constants';
import { useBuildProfile } from '../hooks';
import { BUILDING_STEP_IDS, buildingStepStatus } from '../utils';
import { BuildingProfileStep } from './BuildingProfileStep';

const optionLabel = (field, id) =>
  PROFILE_QUESTIONS.find((question) => question.field === field)?.options.find((option) => option.id === id)
    ?.label;

// After "Looks right": a full-screen sequence on the brand's dark panel while the profile is saved and the
// first track's learning path is built. Steps appear one by one and get a check when their work is done;
// no percentages. Then Home (useBuildProfile). Respects reduced motion.
export function BuildingProfileScreen({ draft, firstName }) {
  const { revealed, isSaved, isPathSettled, path, isPathFailed, saveError, retry } = useBuildProfile(draft);
  const { data: tracks = [] } = useLanguages();
  const chosenTracks = draft.tracks.map((id) => tracks.find((track) => track.id === id)).filter(Boolean);
  const firstTrack = chosenTracks[0];

  const details = {
    level: optionLabel('experience', draft.experience),
    goal: optionLabel('goal', draft.goal),
    tracks: <TrackChips tracks={chosenTracks} />,
    path: pathDetail({ firstTrack, path, isPathFailed, isPathSettled }),
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-brand-deep text-slate-50">
      <div aria-hidden className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,black,transparent)]" />
        <div className="absolute -top-40 left-1/2 h-[30rem] w-[50rem] -translate-x-1/2 rounded-full bg-brand/25 blur-3xl motion-safe:animate-pulse motion-safe:[animation-duration:4s]" />
        <div className="absolute -bottom-48 -left-24 size-[26rem] rounded-full bg-sky-500/15 blur-3xl" />
      </div>
      <main className="relative mx-auto flex min-h-full max-w-md flex-col justify-center px-6 py-14">
        <LogoMark className="size-12 ring-1 ring-white/10 motion-safe:animate-float" />
        <h1 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">Building your profile</h1>
        <p className="mt-2 text-slate-300">
          {firstName ? `Hang on, ${firstName}. ` : ''}This takes a few seconds.
        </p>
        <ol className="mt-10 space-y-3" aria-live="polite">
          {BUILDING_STEP_IDS.map((id, index) => (
            <BuildingProfileStep
              key={id}
              label={BUILDING_PROFILE_STEPS[id]}
              detail={details[id]}
              status={buildingStepStatus({ index, revealed, isSaved, isPathSettled })}
            />
          ))}
        </ol>
        {saveError && (
          <div className="mt-6 rounded-xl bg-background text-foreground">
            <ErrorBanner error={saveError} title="Couldn't save your profile" onRetry={retry} />
          </div>
        )}
      </main>
    </div>
  );
}

function pathDetail({ firstTrack, path, isPathFailed, isPathSettled }) {
  if (!firstTrack) return null;
  if (path?.topic_count)
    return `${firstTrack.name}: ${path.topic_count} topics in ${path.stages?.length ?? 0} stages`;
  if (isPathFailed) return `We'll finish it when you open ${firstTrack.name}`;
  if (isPathSettled) return firstTrack.name;
  return `Picking the ${firstTrack.name} topics you need`;
}

function TrackChips({ tracks }) {
  return (
    <span className="mt-1 flex flex-wrap gap-1.5">
      {tracks.map((track, index) => (
        <span
          key={track.id}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-2.5 py-0.5 text-sm text-slate-100 ring-1 ring-white/15 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-75 motion-safe:fill-mode-both motion-safe:duration-500"
          style={{ animationDelay: `${200 + index * 150}ms` }}
        >
          <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: track.color }} />
          {track.name}
        </span>
      ))}
    </span>
  );
}
