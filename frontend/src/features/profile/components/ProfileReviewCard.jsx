import { useEffect, useRef } from 'react';
import { Check, Info, RotateCcw } from 'lucide-react';
import { BRAND_BUTTON_CLASSES } from '@/components/brand/brandClasses';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguages } from '@/features/languages/hooks';
import { cn } from '@/lib/utils';
import { isProfileComplete, unavailableSubjectsNote } from '../utils';
import { ProfileChips } from './ProfileChips';
import { TrackChipsEditor } from './TrackChipsEditor';

// "Here's what I understood": the AI's sentence about the learner, level / goal / focus as chips they can
// change, the tracks to start with (at least one) and subjects we don't offer yet. After the choice cards
// there is no sentence. Its heading takes focus when it appears.
export function ProfileReviewCard({ draft, onChange, onConfirm, onStartOver }) {
  const { data: tracks } = useLanguages();
  const headingRef = useRef(null);
  const unavailableNote = unavailableSubjectsNote(draft.requested_unavailable);
  const knownTrackIds = draft.tracks.filter((id) => tracks?.some((track) => track.id === id));
  const canConfirm = isProfileComplete(draft) && knownTrackIds.length > 0;

  useEffect(() => headingRef.current?.focus(), []);

  return (
    <section
      aria-labelledby="profile-review-heading"
      className="overflow-hidden rounded-2xl border bg-card shadow-lg shadow-black/5 dark:shadow-black/30"
    >
      <div className="space-y-5 bg-gradient-to-b from-brand/10 to-transparent p-5 sm:p-6">
        <div className="space-y-2">
          <h2
            id="profile-review-heading"
            ref={headingRef}
            tabIndex={-1}
            className="text-lg font-semibold tracking-tight outline-none"
          >
            {draft.summary ? "Here's what I understood" : 'Your learning profile'}
          </h2>
          {draft.summary && <p className="text-pretty text-foreground/90">{draft.summary}</p>}
        </div>
        <ReviewRow label="About you">
          <ProfileChips values={draft} onChange={(field, value) => onChange(field, value)} />
        </ReviewRow>
        <ReviewRow label="Tracks to start with">
          {tracks ? (
            <TrackChipsEditor
              trackIds={knownTrackIds}
              tracks={tracks}
              onChange={(trackIds) => onChange('tracks', trackIds)}
            />
          ) : (
            <Skeleton className="h-8 w-48 rounded-full" />
          )}
          {tracks && knownTrackIds.length === 0 && (
            <p className="text-sm text-muted-foreground">Choose at least one track to start with.</p>
          )}
          {unavailableNote && (
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              {unavailableNote}
            </p>
          )}
        </ReviewRow>
        <p className="text-sm text-muted-foreground">
          Tap a chip to change it. We'll pick the topics of each track for you; you can change all of this
          later in Settings.
        </p>
      </div>
      <div className="flex flex-col-reverse gap-2 border-t bg-muted/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Button type="button" variant="ghost" onClick={onStartOver}>
          <RotateCcw aria-hidden /> Start over
        </Button>
        <Button
          type="button"
          size="lg"
          disabled={!canConfirm}
          onClick={() => onConfirm(knownTrackIds)}
          className={cn('h-11 px-6 text-base', BRAND_BUTTON_CLASSES)}
        >
          <Check aria-hidden /> Looks right
        </Button>
      </div>
    </section>
  );
}

function ReviewRow({ label, children }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
      {children}
    </div>
  );
}
