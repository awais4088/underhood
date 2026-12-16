import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { HEARD_FROM_PROMPT, HEARD_FROM_QUESTION } from '../constants';

// The optional last question, one tap: "How did you hear about Underhood?" as chips, or "Skip". Only for
// us; never sent to the AI. Its prompt takes focus when it appears.
export function HeardFromRow({ onAnswer }) {
  const promptRef = useRef(null);
  useEffect(() => promptRef.current?.focus(), []);

  return (
    <div className="space-y-3" role="group" aria-labelledby="heard-from-prompt">
      <p id="heard-from-prompt" ref={promptRef} tabIndex={-1} className="outline-none">
        {HEARD_FROM_PROMPT}
      </p>
      <div className="flex flex-wrap gap-2">
        {HEARD_FROM_QUESTION.options.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onAnswer(option.id)}
            className="rounded-full border bg-background px-3.5 py-1.5 text-sm font-medium shadow-xs transition-colors hover:border-brand/60 hover:bg-brand/8 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {option.label}
          </button>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-auto rounded-full px-3.5 py-1.5"
          onClick={() => onAnswer(null)}
        >
          Skip
        </Button>
      </div>
    </div>
  );
}
