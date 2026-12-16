import { ATTEMPT_STATUS } from '@/lib/constants';

// One topic's own score in a finished interview: its entry in `topic_scores` (a multi-topic interview
// scores each topic separately, see docs/SCORING.md), or the interview score for a single-topic one.
function topicScore(interview, topicId) {
  const entry = interview.topic_scores?.find((item) => item.topic_id === topicId);
  if (entry) return entry.score;
  return interview.topics.length === 1 ? interview.score : null;
}

// Finished interviews grouped by topic, oldest first: [{ topic, scores }]. Each score is the topic's own
// score, so a strong topic in a mixed interview doesn't lift a weak one.
export function scoresByTopic(interviews) {
  const trends = new Map();
  const oldestFirst = interviews
    .filter((interview) => interview.status === ATTEMPT_STATUS.COMPLETED)
    .toSorted((first, second) => new Date(first.completed_at) - new Date(second.completed_at));
  for (const interview of oldestFirst) {
    for (const topic of interview.topics) {
      const score = topicScore(interview, topic.topic_id);
      if (score === null || score === undefined) continue;
      if (!trends.has(topic.topic_id)) trends.set(topic.topic_id, { topic, scores: [] });
      trends.get(topic.topic_id).scores.push(score);
    }
  }
  return [...trends.values()];
}
