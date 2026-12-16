import { CHAT_FALLBACK_MESSAGE, CHAT_GREETING } from '../constants';
import { CHAT_PHASE } from '../utils';
import { ChatBubble } from './ChatBubble';
import { HeardFromRow } from './HeardFromRow';
import { OnboardingFlow } from './OnboardingFlow';
import { ProfileReviewCard } from './ProfileReviewCard';
import { TypingIndicator } from './TypingIndicator';

// The messages of the onboarding chat: the greeting, the conversation, then whatever the phase needs (the
// typing dots, the choice cards, the summary card, "How did you hear about us?"). Assistant messages in a
// row share one avatar.
export function ChatThread({
  state,
  firstName,
  onChange,
  onConfirm,
  onStartOver,
  onChoicesMade,
  onHeardFrom,
}) {
  const { phase, conversation, draft } = state;
  const messages = [
    ...CHAT_GREETING(firstName).map((content) => ({ role: 'assistant', content })),
    ...conversation,
  ];

  return (
    <div className="space-y-3 pt-2">
      {messages.map((message, index) => (
        <ChatBubble
          // The conversation only grows (or starts over), so the index is a stable key.
          key={index}
          role={message.role}
          showAvatar={message.role === 'user' || messages[index - 1]?.role !== 'assistant'}
        >
          {message.content}
        </ChatBubble>
      ))}
      {phase === CHAT_PHASE.THINKING && <TypingIndicator />}
      {phase === CHAT_PHASE.FALLBACK && (
        <>
          <ChatBubble role="assistant">{CHAT_FALLBACK_MESSAGE}</ChatBubble>
          <ChatBubble role="assistant" showAvatar={false} wide>
            <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
              <OnboardingFlow onComplete={onChoicesMade} />
            </div>
          </ChatBubble>
        </>
      )}
      {phase === CHAT_PHASE.REVIEW && (
        <ChatBubble role="assistant" wide>
          <ProfileReviewCard
            draft={draft}
            onChange={onChange}
            onConfirm={onConfirm}
            onStartOver={onStartOver}
          />
        </ChatBubble>
      )}
      {phase === CHAT_PHASE.HEARD_FROM && (
        <>
          <ChatBubble role="user">Looks right</ChatBubble>
          <ChatBubble role="assistant">
            <HeardFromRow onAnswer={onHeardFrom} />
          </ChatBubble>
        </>
      )}
    </div>
  );
}
