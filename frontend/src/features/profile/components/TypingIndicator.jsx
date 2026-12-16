import { ChatBubble } from './ChatBubble';

// "The AI is writing": three dots that bounce (still with reduced motion), announced as "Thinking…".
export function TypingIndicator() {
  return (
    <ChatBubble role="assistant">
      <span className="flex h-6 items-center gap-1" role="status">
        <span className="sr-only">Thinking…</span>
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            aria-hidden
            className="size-2 rounded-full bg-muted-foreground/60 motion-safe:animate-bounce"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
    </ChatBubble>
  );
}
