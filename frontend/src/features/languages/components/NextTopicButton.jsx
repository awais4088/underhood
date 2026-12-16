import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';

// Link to the next recommended topic of a track, in the track's accent color. Without a `label` it
// names the topic ("Next: Closures").
export function NextTopicButton({ languageId, nextTopic, label }) {
  if (!nextTopic) return null;
  return (
    <Button asChild className="bg-track text-track-foreground hover:bg-track/90">
      <Link to={routes.topic(languageId, nextTopic.topic_id)}>
        {label ?? `Next: ${nextTopic.title}`} <ArrowRight aria-hidden />
      </Link>
    </Button>
  );
}
