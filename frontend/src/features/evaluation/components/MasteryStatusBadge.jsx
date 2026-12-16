import { StatusBadge } from '@/components/common/StatusBadge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { MASTERY_STATUS_DESCRIPTIONS, MASTERY_STATUS_LABELS, MASTERY_STATUS_STYLES } from '../constants';

// A topic's status (topicDisplayStatus) as a badge; hovering or focusing it explains the status.
export function MasteryStatusBadge({ status }) {
  const style = MASTERY_STATUS_STYLES[status] ?? MASTERY_STATUS_STYLES.not_started;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="rounded-md">
          <StatusBadge tone={style.tone} icon={style.icon}>
            {MASTERY_STATUS_LABELS[status] ?? status}
          </StatusBadge>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{MASTERY_STATUS_DESCRIPTIONS[status]}</TooltipContent>
    </Tooltip>
  );
}
