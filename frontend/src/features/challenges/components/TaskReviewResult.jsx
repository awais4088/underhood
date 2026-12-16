import { CodeEditor } from '@/components/common/CodeEditor';
import { Markdown } from '@/components/common/Markdown';
import { ScoreBadge } from '@/components/common/ScoreBadge';

// The AI's review of a hands-on task: a score and feedback per requirement, a summary, an improved
// version of the answer and the reference answer. `mode` is the answer's editor mode.
export function TaskReviewResult({ review, spec, mode }) {
  return (
    <div className="space-y-4 border-t pt-4">
      <div className="space-y-2">
        <p className="font-medium">Review</p>
        {review.summary && <p className="text-sm">{review.summary}</p>}
        <ul className="space-y-2">
          {review.points.map((point, index) => (
            <li key={index} className="space-y-1 rounded-md border px-3 py-2 text-sm">
              <span className="flex items-start justify-between gap-2">
                <span className="font-medium">{point.requirement}</span>
                <ScoreBadge score={point.score * 100} />
              </span>
              {point.feedback && <span className="block text-muted-foreground">{point.feedback}</span>}
            </li>
          ))}
        </ul>
      </div>
      {review.improved_answer && (
        <div className="space-y-1">
          <p className="font-medium">Your answer, improved</p>
          <CodeEditor
            value={review.improved_answer}
            mode={mode}
            label="Improved answer"
            readOnly
            minHeight="0"
          />
        </div>
      )}
      {spec.reference_answer && (
        <div className="space-y-1">
          <p className="font-medium">A reference answer</p>
          <CodeEditor
            value={spec.reference_answer}
            mode={mode}
            label="Reference answer"
            readOnly
            minHeight="0"
          />
        </div>
      )}
      {spec.solution_explanation && <Markdown>{spec.solution_explanation}</Markdown>}
    </div>
  );
}
