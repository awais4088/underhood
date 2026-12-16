import { CheckCircle2, XCircle } from 'lucide-react';
import { Markdown } from '@/components/common/Markdown';
import { ScoreBadge } from '@/components/common/ScoreBadge';
import { ATTENTION_BOX_CLASSES, ATTENTION_ICON_CLASSES } from '@/components/common/tones';
import { cn } from '@/lib/utils';
import { QUESTION_TYPES } from '../constants';
import { QuestionHeader } from './QuestionHeader';

function MultipleChoiceReview({ question, answer }) {
  return (
    <ul className="space-y-1">
      {question.options.map((option, optionIndex) => {
        const isCorrect = optionIndex === question.correct_index;
        const isChosen = optionIndex === answer;
        return (
          <li
            key={optionIndex}
            className={cn(
              'flex items-start gap-2 rounded-md border px-3 py-2 text-sm',
              isCorrect && 'border-success/50 bg-success/10',
              isChosen && !isCorrect && ATTENTION_BOX_CLASSES,
            )}
          >
            {isCorrect ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            ) : isChosen ? (
              <XCircle className={cn('mt-0.5 size-4 shrink-0', ATTENTION_ICON_CLASSES)} aria-hidden />
            ) : (
              <span className="size-4 shrink-0" />
            )}
            <span>
              {isCorrect && <span className="sr-only">Correct answer: </span>}
              {option}
              {isChosen && <span className="ml-2 text-muted-foreground">(your answer)</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// A graded question with the learner's answer, feedback and the explanation.
export function QuestionResult({ question, index, answer, result }) {
  return (
    <section className="space-y-3 rounded-lg border p-4" aria-label={`Question ${index + 1} result`}>
      <div className="flex items-start justify-between gap-2">
        <QuestionHeader question={question} number={index + 1} />
        <ScoreBadge score={result.score * 100} />
      </div>
      {question.type === QUESTION_TYPES.MULTIPLE_CHOICE ? (
        <MultipleChoiceReview question={question} answer={answer} />
      ) : (
        <div className="space-y-2 text-sm">
          <p className="font-medium">Your answer</p>
          <p className="whitespace-pre-wrap rounded-md bg-muted p-3">{answer || 'No answer.'}</p>
          {result.feedback && (
            <p>
              <span className="font-medium">Feedback: </span>
              {result.feedback}
            </p>
          )}
        </div>
      )}
      {question.explanation && (
        <div className="space-y-1 border-t pt-3 text-sm">
          <p className="font-medium">Explanation</p>
          <Markdown className="text-sm">{question.explanation}</Markdown>
        </div>
      )}
    </section>
  );
}
