import { Sparkline } from '@/components/common/Sparkline';
import { ScoreBadge } from '@/components/common/ScoreBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ATTEMPT_STATUS } from '@/lib/constants';

// Groups completed interviews by concept: [{ topic, scores (oldest first) }].
// A multi-concept interview counts for each of its concepts with its overall score.
function scoresByConcept(interviews) {
  const trends = new Map();
  const oldestFirst = interviews
    .filter((interview) => interview.status === ATTEMPT_STATUS.COMPLETED)
    .toSorted((first, second) => new Date(first.completed_at) - new Date(second.completed_at));
  for (const interview of oldestFirst) {
    for (const topic of interview.topics) {
      if (!trends.has(topic.topic_id)) trends.set(topic.topic_id, { topic, scores: [] });
      trends.get(topic.topic_id).scores.push(interview.score);
    }
  }
  return [...trends.values()];
}

export function ConceptScoreTrends({ interviews }) {
  const trends = scoresByConcept(interviews);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Improvement over time</CardTitle>
        <CardDescription>Interview scores per concept, oldest to newest.</CardDescription>
      </CardHeader>
      <CardContent>
        {trends.length === 0 ? (
          <p className="text-sm text-muted-foreground">Complete an interview to start tracking.</p>
        ) : (
          <ul className="space-y-3">
            {trends.map(({ topic, scores }) => (
              <li key={topic.topic_id} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate">{topic.title}</span>
                <span className="flex items-center gap-2">
                  <Sparkline values={scores} label={`Interview scores for ${topic.title}`} />
                  <ScoreBadge score={scores.at(-1)} label="Latest" />
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
