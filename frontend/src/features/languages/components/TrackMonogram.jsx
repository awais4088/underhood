import { cn } from '@/lib/utils';
import { trackMonogram } from '../utils';

// A track's two-letter badge on its color. Needs the track's CSS variables (trackThemeStyle) on a parent.
export function TrackMonogram({ name, className }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-11 shrink-0 items-center justify-center rounded-xl bg-track text-base font-semibold text-track-foreground shadow-sm ring-4 ring-track/15',
        className,
      )}
    >
      {trackMonogram(name)}
    </span>
  );
}
