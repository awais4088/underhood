import { useTheme } from '@/app/ThemeProvider';
import { trackThemeStyle } from '@/lib/trackTheme';

// One track on the landing page: its color, name, tagline and size. The colors come from the catalog.
export function CatalogTrackCard({ track }) {
  const { theme } = useTheme();
  return (
    <li
      className="group relative overflow-hidden rounded-2xl border bg-card p-6 shadow-xs transition-shadow hover:shadow-md"
      style={trackThemeStyle(track.color, theme)}
    >
      <div
        aria-hidden
        className="absolute -top-16 -right-16 size-40 rounded-full bg-track opacity-15 blur-2xl transition-opacity group-hover:opacity-25"
      />
      <div className="relative space-y-3">
        <div className="flex items-center gap-3">
          <span aria-hidden className="size-3 rounded-full bg-track ring-4 ring-track/20" />
          <h3 className="text-xl font-semibold tracking-tight">{track.name}</h3>
        </div>
        {track.track_name && track.track_name !== track.name && (
          <p className="text-sm font-medium text-track-ink">{track.track_name}</p>
        )}
        <p className="text-pretty text-muted-foreground">{track.tagline}</p>
        <dl className="flex flex-wrap gap-x-5 gap-y-1 pt-2 text-sm">
          <TrackCount value={track.module_count} label="modules" />
          <TrackCount value={track.topic_count} label="topics" />
          {track.hands_on_count > 0 && <TrackCount value={track.hands_on_count} label="hands-on" />}
        </dl>
      </div>
    </li>
  );
}

function TrackCount({ value, label }) {
  if (value === undefined || value === null) return null;
  return (
    <div className="flex items-baseline gap-1">
      <dt className="sr-only">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
      <span aria-hidden className="text-muted-foreground">
        {label}
      </span>
    </div>
  );
}
