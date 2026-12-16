import { Award, BookOpen, CheckCircle2, Circle, MessagesSquare } from 'lucide-react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { MASTERY_STATUS_LABELS } from '../constants';

const STATUS_STYLE = {
  not_started: { tone: 'neutral', icon: Circle },
  learned: { tone: 'info', icon: BookOpen },
  assessment_passed: { tone: 'info', icon: CheckCircle2 },
  interview_attempted: { tone: 'warning', icon: MessagesSquare },
  interview_ready: { tone: 'success', icon: Award },
};

export function MasteryStatusBadge({ status }) {
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.not_started;
  return (
    <StatusBadge tone={style.tone} icon={style.icon}>
      {MASTERY_STATUS_LABELS[status] ?? status}
    </StatusBadge>
  );
}
