import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send } from 'lucide-react';
import { CharacterCount } from '@/components/common/CharacterCount';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { MAX_ANSWER_LENGTH } from '../constants';

const ANSWER_FIELD_ID = 'interview-answer';
const ANSWER_COUNT_ID = 'interview-answer-count';
// Disabled look for controls that stay focusable (aria-disabled) while the interviewer replies.
const WAITING_CLASSES = 'aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

// Adds dictated text to the answer without going over the length limit.
const appendDictation = (answer, text) => (answer ? `${answer} ${text}` : text).slice(0, MAX_ANSWER_LENGTH);

// Answer input with optional voice dictation (only shown when the browser supports it).
// onSubmit(answer, { onSuccess }) sends the answer; the draft is cleared only once it was accepted.
// While `isWaiting`, the controls stay focusable but inactive; when `questionKey` changes (a new
// question arrived) the field is focused again.
export function InterviewAnswerBox({ onSubmit, isWaiting, questionKey }) {
  const [answer, setAnswer] = useState('');
  const fieldRef = useRef(null);
  const speech = useSpeechRecognition({
    onTranscript: (text) => setAnswer((current) => appendDictation(current, text)),
  });

  // Focus the field when a new question arrives, but not when the box first appears.
  const focusedQuestionKey = useRef(questionKey);
  useEffect(() => {
    if (questionKey === focusedQuestionKey.current) return;
    focusedQuestionKey.current = questionKey;
    fieldRef.current?.focus();
  }, [questionKey]);

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = answer.trim();
    if (!trimmed || isWaiting) return;
    speech.stopListening();
    onSubmit(trimmed, { onSuccess: () => setAnswer('') });
  }

  function toggleDictation() {
    if (speech.isListening) speech.stopListening();
    else if (!isWaiting) speech.startListening();
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) handleSubmit(event);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <Label htmlFor={ANSWER_FIELD_ID}>Your answer</Label>
      <Textarea
        ref={fieldRef}
        id={ANSWER_FIELD_ID}
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        onKeyDown={handleKeyDown}
        rows={5}
        maxLength={MAX_ANSWER_LENGTH}
        readOnly={isWaiting}
        aria-disabled={isWaiting}
        aria-describedby={ANSWER_COUNT_ID}
        className={WAITING_CLASSES}
        placeholder="Explain your reasoning as you would out loud. Ctrl+Enter to send."
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CharacterCount
          id={ANSWER_COUNT_ID}
          length={answer.length}
          maxLength={MAX_ANSWER_LENGTH}
          className="mr-auto"
        />
        {speech.isSupported && (
          <Button
            type="button"
            variant="outline"
            onClick={toggleDictation}
            aria-disabled={isWaiting}
            aria-pressed={speech.isListening}
            className={WAITING_CLASSES}
          >
            {speech.isListening ? <MicOff /> : <Mic />}
            {speech.isListening ? 'Stop dictation' : 'Dictate'}
          </Button>
        )}
        <Button type="submit" aria-disabled={isWaiting || !answer.trim()} className={WAITING_CLASSES}>
          <Send /> Send answer
        </Button>
      </div>
    </form>
  );
}
