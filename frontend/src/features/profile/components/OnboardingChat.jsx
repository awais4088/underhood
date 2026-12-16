import { useEffect, useRef } from 'react';
import { CHAT_PHASE, canSendMessage } from '../utils';
import { useOnboardingChat } from '../hooks';
import { BuildingProfileScreen } from './BuildingProfileScreen';
import { ChatAnnouncer } from './ChatAnnouncer';
import { ChatComposer } from './ChatComposer';
import { ChatThread } from './ChatThread';

const scrollBehavior = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

// Onboarding as a chat (docs/LEARNING_PATHS.md): the learner describes themselves, the AI may ask a few
// questions, then "Here's what I understood" to check, the optional "How did you hear about us?" and
// "Building your profile". When the AI can't read the chat, the choice cards take over.
export function OnboardingChat({ firstName }) {
  const { state, dispatch, sendMessage } = useOnboardingChat();
  const textareaRef = useRef(null);
  const endRef = useRef(null);
  const { phase, conversation } = state;
  const isComposing = phase === CHAT_PHASE.COMPOSING || phase === CHAT_PHASE.THINKING;
  const isFirstMessage = !conversation.some((message) => message.role === 'user');

  // Keep the newest message in view, and the box focused while the learner is answering.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'end' });
    if (phase === CHAT_PHASE.COMPOSING && conversation.length > 0) textareaRef.current?.focus();
  }, [phase, conversation.length]);

  if (phase === CHAT_PHASE.BUILDING)
    return <BuildingProfileScreen draft={state.draft} firstName={firstName} />;

  return (
    <div className="flex flex-1 flex-col">
      <ChatAnnouncer state={state} />
      <ChatThread
        state={state}
        firstName={firstName}
        onChange={(field, value) => dispatch({ type: 'changed', field, value })}
        onConfirm={(trackIds) => {
          dispatch({ type: 'changed', field: 'tracks', value: trackIds });
          dispatch({ type: 'confirmed' });
        }}
        onStartOver={() => {
          dispatch({ type: 'started_over' });
          requestAnimationFrame(() => textareaRef.current?.focus());
        }}
        onChoicesMade={(values) => dispatch({ type: 'choices_made', values })}
        onHeardFrom={(value) => dispatch({ type: 'heard_from', value })}
      />
      <div ref={endRef} className="h-px" />
      {/* Pushes the box to the bottom of the screen while the conversation is short. */}
      <div className="flex-1" />
      {isComposing && (
        <div className="sticky bottom-0 z-10 mt-6 bg-gradient-to-t from-background via-background/95 to-transparent pt-6 pb-4 sm:pb-6">
          <ChatComposer
            textareaRef={textareaRef}
            value={state.input}
            onChange={(text) => dispatch({ type: 'typed', text })}
            onSend={sendMessage}
            canSend={canSendMessage(state)}
            isFirstMessage={isFirstMessage}
            isBusy={phase === CHAT_PHASE.THINKING}
            error={state.error}
          />
        </div>
      )}
    </div>
  );
}
