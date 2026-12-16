import { Plus, X } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// The tracks the learner will start with, as chips in each track's color. A chip's × removes it (not the
// last one: at least one track); "Add" lists the other tracks. `tracks` is every track (id, name, color).
export function TrackChipsEditor({ trackIds, tracks, onChange }) {
  const chosen = trackIds.map((id) => tracks.find((track) => track.id === id)).filter(Boolean);
  const others = tracks.filter((track) => !trackIds.includes(track.id));
  const canRemove = chosen.length > 1;

  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label="Your tracks">
      {chosen.map((track, index) => (
        <li
          key={track.id}
          className="inline-flex items-center gap-2 rounded-full border py-1 pr-1 pl-3 text-sm font-medium shadow-xs motion-safe:animate-rise"
          style={{
            animationDelay: `${index * 90}ms`,
            borderColor: `color-mix(in oklab, ${track.color} 55%, transparent)`,
            backgroundColor: `color-mix(in oklab, ${track.color} 12%, transparent)`,
          }}
        >
          <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: track.color }} />
          {track.name}
          {canRemove ? (
            <button
              type="button"
              onClick={() => onChange(trackIds.filter((id) => id !== track.id))}
              className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <X className="size-3.5" aria-hidden />
              <span className="sr-only">Remove {track.name}</span>
            </button>
          ) : (
            <span className="w-1.5" />
          )}
        </li>
      ))}
      {others.length > 0 && (
        <li>
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex items-center gap-1.5 rounded-full border border-dashed px-3 py-1.5 text-sm text-muted-foreground transition-colors outline-none hover:border-brand/50 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
              <Plus className="size-3.5" aria-hidden />{' '}
              {chosen.length === 0 ? 'Choose a track' : 'Add a track'}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {others.map((track) => (
                <DropdownMenuItem key={track.id} onSelect={() => onChange([...trackIds, track.id])}>
                  <span
                    aria-hidden
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: track.color }}
                  />
                  {track.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </li>
      )}
    </ul>
  );
}
