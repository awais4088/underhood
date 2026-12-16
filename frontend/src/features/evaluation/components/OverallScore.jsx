import { Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';

// The overall language score, marked provisional while evaluation data is incomplete.
export function OverallScore({ evaluation, size = 'large' }) {
  const hasScore = evaluation.overall !== null;
  return (
    <div className="flex items-baseline gap-2">
      <span className={cn('font-semibold tabular-nums', size === 'large' ? 'text-4xl' : 'text-2xl')}>
        {hasScore ? formatPercent(evaluation.overall) : 'No data yet'}
      </span>
      {hasScore && evaluation.provisional && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-1 text-xs text-warning underline-offset-2 hover:underline"
            >
              <Info className="size-3.5" aria-hidden /> Provisional
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">{evaluation.reasons.join(' ')}</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
