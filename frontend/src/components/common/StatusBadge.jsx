import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { TONE_BADGE_CLASSES } from './tones';

// A label with a semantic tone: neutral, info, success, warning or danger.
export function StatusBadge({ tone = 'neutral', icon: Icon, children, className }) {
  return (
    <Badge variant="outline" className={cn(TONE_BADGE_CLASSES[tone], className)}>
      {Icon && <Icon aria-hidden />}
      {children}
    </Badge>
  );
}
