import { Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { earlyEstimateDetails } from '../utils';

// "Early estimate" next to a track score that still rests on little data (API `provisional`); the
// tooltip says what it is based on so far. `labels`: categoryLabels(track kind).
export function EarlyEstimateBadge({ evaluation, labels }) {
  if (!evaluation.provisional) return null;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-sm text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          <Info className="size-3.5" aria-hidden /> Early estimate
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs space-y-1">
        <p>Based on only a few topics so far. It settles as you do more.</p>
        <ul>
          {earlyEstimateDetails(evaluation, labels).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </TooltipContent>
    </Tooltip>
  );
}
