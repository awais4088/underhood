import { ATTEMPT_STATUS_DESCRIPTIONS, ATTEMPT_STATUS_LABELS } from '@/lib/constants';
import { StatusBadge } from './StatusBadge';

// Stopped attempts are muted, never red: stopping is a normal choice, not an error.
const STATUS_TONES = { in_progress: 'neutral', completed: 'success', abandoned: 'neutral' };

// Status of a quiz, coding challenge or interview attempt; the native tooltip explains it.
export function AttemptStatusBadge({ status }) {
  return (
    <StatusBadge tone={STATUS_TONES[status] ?? 'neutral'} title={ATTEMPT_STATUS_DESCRIPTIONS[status]}>
      {ATTEMPT_STATUS_LABELS[status] ?? status}
    </StatusBadge>
  );
}
