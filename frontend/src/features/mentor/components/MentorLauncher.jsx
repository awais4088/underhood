import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

// Floating button that opens the mentor (bottom right; the React Query devtools sit bottom left).
export function MentorLauncher({ onOpen }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          onClick={onOpen}
          className="fixed right-4 bottom-4 z-30 size-12 rounded-full bg-track p-0 text-track-foreground shadow-lg hover:bg-track/90 sm:h-11 sm:w-auto sm:px-4 md:right-6 md:bottom-6"
          aria-keyshortcuts="/ Control+J Meta+J"
        >
          <Sparkles aria-hidden />
          <span className="sr-only sm:not-sr-only">Ask mentor</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="left">
        Ask the AI mentor about this page <Kbd>/</Kbd> or <Kbd>Ctrl</Kbd>
        <Kbd>J</Kbd>
      </TooltipContent>
    </Tooltip>
  );
}
