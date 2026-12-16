import { ScoreBadge } from '@/components/common/ScoreBadge';
import { Sparkline } from '@/components/common/Sparkline';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPercent } from '@/lib/format';
import { scoresByTopic } from '../utils';

// Interview scores per topic over time (each topic's own score, also in mixed interviews). Renders
// nothing before the first finished interview.
export function TopicScoreTrends({ interviews, readyMark }) {
  const trends = scoresByTopic(interviews);
  if (trends.length === 0) return null;
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-base">Interview scores over time</CardTitle>
        <CardDescription>Each topic's interview scores, oldest to newest.</CardDescription>
      </CardHeader>
      <CardContent className="px-4">
        <ul className="space-y-3">
          {trends.map(({ topic, scores }) => (
            <li key={topic.topic_id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="min-w-0 flex-1 max-sm:basis-full sm:truncate">{topic.title}</span>
              <span className="flex items-center gap-2">
                <Sparkline
                  values={scores}
                  label={`Interview scores for ${topic.title}: ${scores.map((score) => formatPercent(score)).join(', ')}`}
                />
                <ScoreBadge score={scores.at(-1)} label="Latest" goodScore={readyMark} />
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
