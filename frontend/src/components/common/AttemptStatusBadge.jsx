import { ATTEMPT_STATUS_LABELS } from '@/lib/constants';
import { StatusBadge } from './StatusBadge';

const STATUS_TONES = { in_progress: 'info', completed: 'success', abandoned: 'neutral' };

// Status of an assessment, coding challenge or interview attempt.
export function AttemptStatusBadge({ status }) {
  return (
    <StatusBadge tone={STATUS_TONES[status] ?? 'neutral'}>
      {ATTEMPT_STATUS_LABELS[status] ?? status}
    </StatusBadge>
  );
}
