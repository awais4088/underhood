import { useState } from 'react';
import { Plus } from 'lucide-react';
import { AddTrackDialog } from './AddTrackDialog';

// The last card of Home's track grid: opens the dialog with the tracks the learner can still add. The
// colored dots preview them. Hidden when there is nothing to add.
export function AddTrackCard({ tracks }) {
  const [isOpen, setOpen] = useState(false);
  if (tracks.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex min-h-48 w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed bg-card/40 p-6 text-center transition-colors outline-none hover:border-brand/60 hover:bg-brand/5 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-brand/12 text-brand-ink transition-transform motion-safe:group-hover:scale-105">
          <Plus className="size-6" aria-hidden />
        </span>
        <span className="text-lg font-semibold">Add a track</span>
        <span className="flex items-center gap-1.5" aria-hidden>
          {tracks.map((track) => (
            <span key={track.id} className="size-2.5 rounded-full" style={{ backgroundColor: track.color }} />
          ))}
        </span>
        <span className="text-sm text-muted-foreground">{tracks.map((track) => track.name).join(', ')}</span>
      </button>
      <AddTrackDialog open={isOpen} onOpenChange={setOpen} tracks={tracks} />
    </>
  );
}
