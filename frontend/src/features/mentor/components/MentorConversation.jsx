import { useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { Markdown } from '@/components/common/Markdown';
import { cn } from '@/lib/utils';
import { MENTOR_ROLES } from '../constants';

// The messages as chat bubbles (the mentor's replies rendered as Markdown), scrolled to the newest.
export function MentorConversation({ messages, isThinking }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, isThinking]);

  return (
    <div className="flex-1 p-4">
      <ol className="space-y-4" aria-label="Conversation with the mentor" aria-live="polite">
        {messages.map((message, index) => {
          const isMentor = message.role === MENTOR_ROLES.ASSISTANT;
          return (
            <li key={index} className={cn('flex', isMentor ? 'justify-start' : 'justify-end')}>
              <div
                className={cn(
                  'min-w-0 rounded-2xl px-3.5 py-2.5 text-sm',
                  isMentor
                    ? 'w-full rounded-bl-sm border bg-card'
                    : 'max-w-[85%] rounded-br-sm border border-track/30 bg-track/10',
                )}
              >
                <p className="sr-only">{isMentor ? 'Mentor' : 'You'}:</p>
                {isMentor ? (
                  <Markdown className="prose-sm">{message.content}</Markdown>
                ) : (
                  <Markdown className="prose-sm prose-p:my-1 prose-blockquote:my-1">
                    {message.content}
                  </Markdown>
                )}
              </div>
            </li>
          );
        })}
        {isThinking && (
          <li className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <Loader2 className="size-4 animate-spin text-track-ink" aria-hidden /> Thinking…
          </li>
        )}
      </ol>
      <div ref={endRef} />
    </div>
  );
}
