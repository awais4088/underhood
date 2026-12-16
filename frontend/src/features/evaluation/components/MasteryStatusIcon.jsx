import { TONE_TEXT_CLASSES } from '@/components/common/tones';
import { cn } from '@/lib/utils';
import { MASTERY_STATUS_DESCRIPTIONS, MASTERY_STATUS_LABELS, MASTERY_STATUS_STYLES } from '../constants';
import { topicDisplayStatus } from '../utils';

// A topic's status as a small icon (curriculum tree). A topic whose quiz is locked shows a small lock;
// its lesson is still open. The label is read by screen readers and shown as the native tooltip, so the
// icon can sit inside a link.
export function MasteryStatusIcon({ concept, className }) {
  const status = topicDisplayStatus(concept);
  const style = MASTERY_STATUS_STYLES[status] ?? MASTERY_STATUS_STYLES.not_started;
  const Icon = style.icon;
  return (
    <span title={MASTERY_STATUS_DESCRIPTIONS[status]} className={cn('flex shrink-0', className)}>
      <Icon className={cn('size-4', TONE_TEXT_CLASSES[style.tone])} aria-hidden />
      <span className="sr-only">{MASTERY_STATUS_LABELS[status] ?? status}:</span>
    </span>
  );
}
