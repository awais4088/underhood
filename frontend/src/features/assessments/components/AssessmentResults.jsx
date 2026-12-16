import { Link } from 'react-router-dom';
import { Award, RotateCcw } from 'lucide-react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TOPIC_TABS } from '@/features/topics/constants';
import { formatPercent } from '@/lib/format';
import { routes } from '@/lib/routes';
import { QuestionResult } from './QuestionResult';

export function AssessmentResults({ languageId, assessment }) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Result</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-4">
          <span className="text-4xl font-semibold tabular-nums">{formatPercent(assessment.score)}</span>
          <StatusBadge
            tone={assessment.passed ? 'success' : 'danger'}
            icon={assessment.passed ? Award : undefined}
          >
            {assessment.passed ? 'Passed' : 'Not passed'}
          </StatusBadge>
          <span className="text-sm text-muted-foreground">
            Pass mark: {formatPercent(assessment.pass_threshold)}
          </span>
          <Button asChild variant="outline" className="ml-auto">
            <Link
              to={routes.topic(languageId, assessment.topic_id, {
                tab: assessment.passed ? TOPIC_TABS.INTERVIEW : TOPIC_TABS.ASSESSMENT,
              })}
            >
              <RotateCcw /> {assessment.passed ? 'Back to topic' : 'Review and try again'}
            </Link>
          </Button>
        </CardContent>
      </Card>
      {assessment.questions.map((question, index) => (
        <QuestionResult
          key={index}
          question={question}
          index={index}
          answer={assessment.answers?.[index]}
          result={assessment.results[index]}
        />
      ))}
    </div>
  );
}
