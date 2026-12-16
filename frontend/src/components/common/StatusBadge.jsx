import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { TONE_BADGE_CLASSES } from './tones';

// A label with a semantic tone: neutral, info, success, caution or attention
// (tones.js).
export function StatusBadge({ tone = 'neutral', icon: Icon, title, children, className }) {
  return (
    <Badge variant="outline" title={title} className={cn(TONE_BADGE_CLASSES[tone], className)}>
      {Icon && <Icon aria-hidden />}
      {children}
    </Badge>
  );
}
