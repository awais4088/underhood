import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAiStatus } from '../hooks';

export const AI_MISSING_REASON = "Needs an AI model. See “AI isn't set up” at the top of the page.";

// A Button for an action that calls the AI (start a quiz, send an answer…). When the backend has no AI
// provider it is disabled and a tooltip says why; otherwise it is a plain Button with the same props.
export function AiButton({ disabled, ...props }) {
  const { isAiMissing } = useAiStatus();
  if (!isAiMissing) return <Button disabled={disabled} {...props} />;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* A disabled button gets no pointer or focus events, so the wrapper carries the tooltip. */}
        <span tabIndex={0} className="inline-flex rounded-md">
          <Button {...props} disabled />
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{AI_MISSING_REASON}</TooltipContent>
    </Tooltip>
  );
}
