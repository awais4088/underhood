import { Bot, User } from 'lucide-react';
import { Markdown } from '@/components/common/Markdown';
import { cn } from '@/lib/utils';
import { INTERVIEW_ROLES } from '../constants';

// The conversation, interviewer on the left and candidate on the right.
export function InterviewTranscript({ turns }) {
  return (
    <ol className="space-y-4" aria-label="Interview transcript">
      {turns.map((turn, index) => {
        const isInterviewer = turn.role === INTERVIEW_ROLES.INTERVIEWER;
        return (
          <li key={index} className={cn('flex gap-3', !isInterviewer && 'flex-row-reverse')}>
            <span
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-full',
                isInterviewer ? 'bg-track/15 text-track-ink' : 'bg-muted',
              )}
              aria-hidden
            >
              {isInterviewer ? <Bot className="size-4" /> : <User className="size-4" />}
            </span>
            <div
              className={cn(
                'max-w-[85%] rounded-lg border px-4 py-3',
                isInterviewer ? 'bg-card' : 'bg-muted/60',
              )}
            >
              <p className="sr-only">{isInterviewer ? 'Interviewer' : 'You'}:</p>
              {isInterviewer ? (
                <Markdown>{turn.content}</Markdown>
              ) : (
                <p className="whitespace-pre-wrap">{turn.content}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
