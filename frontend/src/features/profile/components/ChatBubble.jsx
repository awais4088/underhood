import { LogoMark } from '@/components/brand/LogoMark';
import { cn } from '@/lib/utils';

// One chat message. The assistant's sit on the left with the logo (only on the first of a run, `showAvatar`),
// the learner's on the right in the brand color. `children` may be a card (the summary, the choices).
export function ChatBubble({ role, showAvatar = true, wide = false, children }) {
  const isUser = role === 'user';
  return (
    <div className={cn('flex gap-3 motion-safe:animate-rise', isUser && 'justify-end')}>
      {!isUser && (
        <span className="w-8 shrink-0 pt-0.5">
          {showAvatar && <LogoMark className="size-8 rounded-lg ring-1 ring-border" />}
        </span>
      )}
      <div
        className={cn(
          'min-w-0 text-[0.9375rem] leading-relaxed',
          isUser
            ? 'max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2.5 whitespace-pre-wrap text-brand-foreground shadow-sm sm:max-w-[75%]'
            : 'rounded-2xl rounded-tl-md',
          !isUser && !wide && 'max-w-[85%] border bg-card px-4 py-2.5 shadow-xs sm:max-w-[80%]',
          !isUser && wide && 'w-full',
        )}
      >
        <span className="sr-only">{isUser ? 'You: ' : 'Underhood: '}</span>
        {children}
      </div>
    </div>
  );
}
