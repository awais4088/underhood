import { Markdown } from '@/components/common/Markdown';
import { cn } from '@/lib/utils';
import { MENTOR_ROLES } from '../constants';

export function MentorMessages({ messages }) {
  return (
    <ol className="space-y-3" aria-label="Mentor conversation" aria-live="polite">
      {messages.map((message, index) => {
        const isMentor = message.role === MENTOR_ROLES.ASSISTANT;
        return (
          <li
            key={index}
            className={cn('rounded-lg px-3 py-2 text-sm', isMentor ? 'border bg-card' : 'ml-6 bg-muted')}
          >
            <p className="sr-only">{isMentor ? 'Mentor' : 'You'}:</p>
            {isMentor ? (
              <Markdown className="prose-sm">{message.content}</Markdown>
            ) : (
              <p className="whitespace-pre-wrap">{message.content}</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
