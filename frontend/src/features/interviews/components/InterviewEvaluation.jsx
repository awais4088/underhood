import { Markdown } from '@/components/common/Markdown';
import { ScoreBadge } from '@/components/common/ScoreBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPercent } from '@/lib/format';
import { READINESS_LABELS, READINESS_TONES } from '../constants';
import { CompetencyScores } from './CompetencyScores';
import { EvaluationList } from './EvaluationList';

// The full report for a completed interview.
export function InterviewEvaluation({ interview }) {
  const evaluation = interview.evaluation;
  const topicTitles = Object.fromEntries(interview.topics.map((topic) => [topic.topic_id, topic.title]));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Interview result</CardTitle>
          <CardDescription>{evaluation.summary}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-4xl font-semibold tabular-nums">
              {formatPercent(evaluation.overall_score)}
            </span>
            <StatusBadge tone={READINESS_TONES[evaluation.readiness]}>
              {READINESS_LABELS[evaluation.readiness]}
            </StatusBadge>
          </div>
          <CompetencyScores competencies={evaluation.competencies} />
          {evaluation.topic_scores.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {evaluation.topic_scores.map((topicScore, index) => (
                <ScoreBadge
                  key={index}
                  label={topicTitles[topicScore.topic_id] ?? topicScore.topic_id}
                  score={topicScore.score}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <EvaluationList title="Strong areas" items={evaluation.strengths} />
        <EvaluationList title="Weak areas" items={evaluation.weaknesses} />
      </div>

      {evaluation.incorrect_or_incomplete.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Incorrect or incomplete explanations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {evaluation.incorrect_or_incomplete.map((item, index) => (
              <div key={index} className="space-y-1">
                <p className="font-medium">{item.question}</p>
                <p className="text-sm text-muted-foreground">{item.issue}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ideal answers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {evaluation.ideal_answers.map((item, index) => (
            <div key={index} className="space-y-2">
              <p className="font-medium">{item.question}</p>
              <Markdown className="text-sm">{item.answer}</Markdown>
            </div>
          ))}
        </CardContent>
      </Card>

      <EvaluationList title="Recommendations" items={evaluation.recommendations} />
    </div>
  );
}
