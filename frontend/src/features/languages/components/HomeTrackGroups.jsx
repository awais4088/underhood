import { Skeleton } from '@/components/ui/skeleton';
import { groupTracksByKind } from '../utils';
import { AddTrackCard } from './AddTrackCard';
import { HomeTrackCard } from './HomeTrackCard';

// The learner's tracks on Home, grouped Languages / Skills under small headers, with "Add a track" at the
// end of the last grid when there are `otherTracks` to add. `handsOnCounts` maps track id to its number of
// hands-on topics (from the catalog) when known.
export function HomeTrackGroups({ tracks, otherTracks = [], handsOnCounts = {} }) {
  const groups = groupTracksByKind(tracks);
  return (
    <div className="space-y-10">
      {groups.length === 0 && (
        <div className="grid gap-5 md:grid-cols-2">
          <AddTrackCard tracks={otherTracks} />
        </div>
      )}
      {groups.map((group, index) => (
        <section key={group.kind} aria-labelledby={`tracks-${group.kind}`} className="space-y-4">
          <h2
            id={`tracks-${group.kind}`}
            className="text-sm font-semibold tracking-wide text-muted-foreground uppercase"
          >
            {group.label}
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            {group.tracks.map((language) => (
              <HomeTrackCard
                key={language.id}
                language={language}
                handsOnCount={handsOnCounts[language.id]}
              />
            ))}
            {index === groups.length - 1 && <AddTrackCard tracks={otherTracks} />}
          </div>
        </section>
      ))}
    </div>
  );
}

// Placeholder cards while the tracks load.
export function HomeTrackGroupsSkeleton() {
  return (
    <div className="space-y-4" role="status">
      <span className="sr-only">Loading tracks…</span>
      <Skeleton className="h-4 w-24" />
      <div className="grid gap-5 md:grid-cols-2">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-72 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
