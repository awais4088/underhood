import { Link } from 'react-router-dom';
import { Loader2, Plus } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';
import { useAddTrack } from '../hooks';
import { TrackMonogram } from './TrackMonogram';

// A track that isn't on the learner's list yet (opened from a link): what it is and one button to add it.
// Once added, the track list refreshes and the track opens (building the learner's path first).
export function TrackNotAddedScreen({ language }) {
  const addTrack = useAddTrack();

  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader isTrackPage />
      <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-12">
        <div
          aria-hidden
          className="absolute top-1/3 left-1/2 -z-10 size-[30rem] -translate-1/2 rounded-full bg-track/12 blur-3xl"
        />
        <section
          aria-labelledby="track-not-added-heading"
          className="w-full max-w-md space-y-6 rounded-2xl border bg-card p-8 text-center shadow-sm motion-safe:animate-rise"
        >
          <TrackMonogram name={language.name} className="mx-auto size-14 text-lg" />
          <div className="space-y-2">
            <h1 id="track-not-added-heading" className="text-2xl font-semibold tracking-tight text-balance">
              Add {language.name} to start it
            </h1>
            <p className="text-pretty text-muted-foreground">{language.tagline}</p>
            <p className="text-sm text-muted-foreground">
              It isn't on your list yet. Adding it builds a learning path for you in this track.
            </p>
          </div>
          <ErrorBanner error={addTrack.error} title="Couldn't add the track" />
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button
              className="bg-track text-track-foreground hover:bg-track/90"
              disabled={addTrack.isPending}
              onClick={() => addTrack.mutate(language.id)}
            >
              {addTrack.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Plus aria-hidden />}
              {addTrack.isPending ? 'Adding…' : 'Add this track'}
            </Button>
            <Button asChild variant="ghost">
              <Link to={routes.home()}>Back to Home</Link>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
