import { summarizeTracks } from '../utils';

// Real progress across every track, as up to three small tiles. A zero is "not yet", so it is left out
// rather than shown as a row of zeros.
export function HomeSummary({ tracks }) {
  const { tracksStarted, topicsCompleted, topicsRead } = summarizeTracks(tracks);
  const stats = [
    { label: tracksStarted === 1 ? 'Track started' : 'Tracks started', value: tracksStarted },
    { label: topicsCompleted === 1 ? 'Topic complete' : 'Topics complete', value: topicsCompleted },
    { label: topicsRead === 1 ? 'Topic read' : 'Topics read', value: topicsRead },
  ].filter((stat) => stat.value > 0);
  if (stats.length === 0) return null;

  return (
    <dl className="grid grid-cols-3 gap-2 sm:gap-3 motion-safe:animate-rise">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="min-w-24 rounded-2xl border bg-card/70 px-4 py-3 shadow-xs backdrop-blur sm:min-w-32 sm:px-5 sm:py-4"
        >
          <dt className="text-xs text-muted-foreground sm:text-sm">{stat.label}</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
