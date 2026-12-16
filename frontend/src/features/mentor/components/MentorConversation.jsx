import { useEffect, useRef } from 'react';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { Markdown } from '@/components/common/Markdown';
import { cn } from '@/lib/utils';
import { MENTOR_ROLES } from '../constants';

// The messages as chat bubbles (the mentor's replies rendered as Markdown), scrolled to the newest. Only
// the latest reply is announced to screen readers, not the whole conversation again.
export function MentorConversation({ messages, isThinking }) {
  const endRef = useRef(null);
  const latestReply = messages.findLast((message) => message.role === MENTOR_ROLES.ASSISTANT);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, isThinking]);

  return (
    <div className="flex-1 p-4">
      <ol className="space-y-4" aria-label="Conversation with the mentor">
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
          <li>
            <AiWorkingNotice label="The mentor is thinking…" hint="Usually 5–30 s." />
          </li>
        )}
      </ol>
      <p className="sr-only" aria-live="polite">
        {latestReply ? `Mentor: ${latestReply.content}` : ''}
      </p>
      <div ref={endRef} />
    </div>
  );
}
