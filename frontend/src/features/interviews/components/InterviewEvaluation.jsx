import { useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CompetencyScores } from './CompetencyScores';
import { EvaluationList } from './EvaluationList';
import { IdealAnswers } from './IdealAnswers';
import { InterviewVerdict } from './InterviewVerdict';

// The interview report of a finished interview: the verdict first, then strengths and weaknesses, the
// competencies as compact bars, what was wrong or missing, ideal answers (collapsed per question) and
// recommendations. Focus moves to the verdict when the report appears.
export function InterviewEvaluation({ interview }) {
  const evaluation = interview.evaluation;
  const verdictRef = useRef(null);

  useEffect(() => {
    verdictRef.current?.focus();
  }, []);

  return (
    <div className="space-y-6">
      <InterviewVerdict ref={verdictRef} interview={interview} />

      <div className="grid gap-6 md:grid-cols-2">
        <EvaluationList title="Strengths" items={evaluation.strengths} />
        <EvaluationList title="To work on" items={evaluation.weaknesses} />
      </div>

      <Card className="gap-3 py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-base">Competencies</CardTitle>
        </CardHeader>
        <CardContent className="px-4">
          <CompetencyScores competencies={evaluation.competencies} />
        </CardContent>
      </Card>

      {evaluation.incorrect_or_incomplete.length > 0 && (
        <Card className="gap-3 py-4">
          <CardHeader className="px-4">
            <CardTitle className="text-base">Incorrect or incomplete explanations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 px-4">
            {evaluation.incorrect_or_incomplete.map((item, index) => (
              <div key={index} className="space-y-1">
                <p className="font-medium">{item.question}</p>
                <p className="text-sm text-muted-foreground">{item.issue}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <IdealAnswers items={evaluation.ideal_answers} />
      <EvaluationList title="Recommendations" items={evaluation.recommendations} />
    </div>
  );
}
