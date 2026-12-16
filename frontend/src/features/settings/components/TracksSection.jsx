import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AddTrackDialog } from '@/features/languages/components/AddTrackDialog';
import { useEnrolledTracks, useRemoveTrack } from '@/features/languages/hooks';
import { errorMessage } from '@/lib/errors';
import { routes } from '@/lib/routes';
import { SettingsSection } from './SettingsSection';

// The learner's tracks: each with "Remove" (only tracks not started yet; the server says so otherwise),
// and "Add a track".
export function TracksSection({ id, title }) {
  const { data: tracks, others } = useEnrolledTracks();
  const removeTrack = useRemoveTrack();
  const [isAdding, setAdding] = useState(false);

  function remove(track) {
    removeTrack.mutate(track.id, {
      onSuccess: () => toast.success(`${track.name} removed from your tracks`),
    });
  }

  return (
    <SettingsSection
      id={id}
      title={title}
      description="The tracks on your Home. Removing one you haven't started is fine; started tracks stay."
    >
      {!tracks && <Skeleton className="h-24 w-full" />}
      {tracks && (
        <ul className="divide-y rounded-xl border">
          {tracks.map((track) => {
            const failed = removeTrack.isError && removeTrack.variables === track.id;
            return (
              <li key={track.id} className="space-y-1 px-4 py-3">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: track.color }}
                  />
                  <Link to={routes.track(track.id)} className="min-w-0 flex-1 font-medium hover:underline">
                    {track.name}
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={removeTrack.isPending}
                    onClick={() => remove(track)}
                  >
                    <X aria-hidden /> Remove<span className="sr-only"> {track.name}</span>
                  </Button>
                </div>
                {failed && (
                  <p className="pl-5.5 text-sm text-muted-foreground" role="status">
                    {errorMessage(removeTrack.error)}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {others.length > 0 && (
        <Button variant="outline" className="mt-4" onClick={() => setAdding(true)}>
          <Plus aria-hidden /> Add a track
        </Button>
      )}
      <AddTrackDialog open={isAdding} onOpenChange={setAdding} tracks={others} />
    </SettingsSection>
  );
}
