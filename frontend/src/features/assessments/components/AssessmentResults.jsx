import { useEffect, useRef } from 'react';
import { QuestionResult } from './QuestionResult';
import { QuizOutcome } from './QuizOutcome';
import { questionsForReview } from '../utils';

function QuestionGroup({ title, items }) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-3" aria-label={title}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {items.map((item) => (
        <QuestionResult
          key={item.index}
          question={item.question}
          index={item.index}
          answer={item.answer}
          result={item.result}
        />
      ))}
    </section>
  );
}

// A graded quiz: the outcome and next step first (QuizOutcome), then the questions to review (missed
// ones first), then the ones answered correctly. Focus moves to the outcome when it appears.
export function AssessmentResults({ languageId, assessment, topic, isNextTopicUnlocked }) {
  const outcomeRef = useRef(null);
  const { missed, correct } = questionsForReview(assessment);

  useEffect(() => {
    outcomeRef.current?.focus();
  }, []);

  return (
    <div className="max-w-3xl space-y-8">
      <QuizOutcome
        ref={outcomeRef}
        languageId={languageId}
        assessment={assessment}
        missedCount={missed.length}
        topic={topic}
        isNextTopicUnlocked={isNextTopicUnlocked}
      />
      <QuestionGroup title={`To review (${missed.length})`} items={missed} />
      <QuestionGroup title={`Answered correctly (${correct.length})`} items={correct} />
    </div>
  );
}
