import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTheme } from '@/app/ThemeProvider';
import { BRAND_BUTTON_CLASSES } from '@/components/brand/brandClasses';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';
import { trackThemeStyle } from '@/lib/trackTheme';
import { recommendedFirstTrack } from '../utils';
import { TrackMonogram } from './TrackMonogram';

// For a learner with no progress yet: the suggested first track and its first topic, with one button.
export function HomeFirstTrackCta({ tracks }) {
  const { theme } = useTheme();
  const track = recommendedFirstTrack(tracks);
  if (!track) return null;

  return (
    <div
      style={trackThemeStyle(track.color, theme)}
      className="w-full max-w-sm space-y-4 rounded-2xl border bg-card/80 p-5 shadow-sm backdrop-blur motion-safe:animate-rise"
    >
      <p className="text-sm font-medium text-muted-foreground">Start your first track</p>
      <div className="flex items-center gap-3">
        <TrackMonogram name={track.name} />
        <div className="min-w-0">
          <p className="font-semibold">{track.name}</p>
          <p className="line-clamp-2 text-sm text-muted-foreground">First topic: {track.next_topic.title}</p>
        </div>
      </div>
      <Button asChild size="lg" className={`w-full ${BRAND_BUTTON_CLASSES}`}>
        <Link to={routes.topic(track.id, track.next_topic.topic_id)}>
          Start {track.name} <ArrowRight aria-hidden />
        </Link>
      </Button>
    </div>
  );
}
