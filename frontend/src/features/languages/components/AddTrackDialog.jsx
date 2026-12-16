import { Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { groupTracksByKind } from '../utils';
import { useAddTrack } from '../hooks';

// The tracks a learner can still add, grouped Languages / Skills, each with "Add". Adding one closes the
// dialog; the track then shows on Home and its path is built the first time it opens.
export function AddTrackDialog({ open, onOpenChange, tracks }) {
  const addTrack = useAddTrack();

  function add(track) {
    addTrack.mutate(track.id, {
      onSuccess: () => {
        toast.success(`${track.name} added to your tracks`);
        onOpenChange(false);
      },
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) addTrack.reset();
        onOpenChange(isOpen);
      }}
    >
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add a track</DialogTitle>
          <DialogDescription>
            We'll build a learning path for you in it, picked for your goal and level.
          </DialogDescription>
        </DialogHeader>
        <ErrorBanner error={addTrack.error} title="Couldn't add the track" />
        {groupTracksByKind(tracks).map((group) => (
          <section key={group.kind} aria-labelledby={`add-${group.kind}`} className="space-y-2">
            <h3
              id={`add-${group.kind}`}
              className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
            >
              {group.label}
            </h3>
            <ul className="space-y-2">
              {group.tracks.map((track) => {
                const isAdding = addTrack.isPending && addTrack.variables === track.id;
                return (
                  <li key={track.id} className="flex items-center gap-3 rounded-xl border p-3">
                    <span
                      aria-hidden
                      className="size-3 shrink-0 rounded-full"
                      style={{ backgroundColor: track.color }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{track.name}</span>
                      <span className="line-clamp-2 block text-sm text-muted-foreground">
                        {track.tagline}
                      </span>
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={addTrack.isPending}
                      onClick={() => add(track)}
                    >
                      {isAdding ? <Loader2 className="animate-spin" aria-hidden /> : <Plus aria-hidden />}
                      Add<span className="sr-only"> {track.name}</span>
                    </Button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </DialogContent>
    </Dialog>
  );
}
