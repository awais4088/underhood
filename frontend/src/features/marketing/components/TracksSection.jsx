import { Skeleton } from '@/components/ui/skeleton';
import { groupTracksByKind } from '@/features/languages/utils';
import { SECTION_IDS, TRACKS_SECTION } from '../constants';
import { CatalogTrackCard } from './CatalogTrackCard';
import { SectionHeading } from './SectionHeading';

// Every track from the public catalog, grouped Languages / Skills. Hidden if the catalog can't load:
// the rest of the page still makes sense without it.
export function TracksSection({ catalogQuery }) {
  const { data: tracks, isPending, isError } = catalogQuery;
  if (isError || (tracks && tracks.length === 0)) return null;

  return (
    <section id={SECTION_IDS.tracks} aria-labelledby="tracks-heading" className="scroll-mt-16 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          id="tracks-heading"
          eyebrow={TRACKS_SECTION.eyebrow}
          title={TRACKS_SECTION.title}
          description={TRACKS_SECTION.description}
        />
        <div className="mt-14 space-y-10">
          {isPending ? (
            <div className="grid gap-5 md:grid-cols-2">
              {[0, 1, 2, 3].map((index) => (
                <Skeleton key={index} className="h-48 rounded-2xl" />
              ))}
            </div>
          ) : (
            groupTracksByKind(tracks).map((group) => (
              <div key={group.kind} className="space-y-4">
                <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  {group.label}
                </h3>
                <ul className="grid gap-5 md:grid-cols-2">
                  {group.tracks.map((track) => (
                    <CatalogTrackCard key={track.id} track={track} />
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
