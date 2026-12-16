import { Badge } from '@/components/ui/badge';
import { CodeSnippet } from '@/components/common/CodeSnippet';
import { Markdown } from '@/components/common/Markdown';
import { QUESTION_KIND_LABELS } from '../constants';

export function QuestionHeader({ question, number }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="font-medium">Question {number}</span>
        <Badge variant="outline">{QUESTION_KIND_LABELS[question.kind] ?? question.kind}</Badge>
      </div>
      <Markdown>{question.prompt}</Markdown>
      <CodeSnippet code={question.code} />
    </div>
  );
}
