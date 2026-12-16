import { describe, expect, it } from 'vitest';
import { scoresByTopic } from './utils';

const topic = (id) => ({ topic_id: id, title: id });
const interview = (completedAt, topics, score, topicScores = [], status = 'completed') => ({
  status,
  completed_at: completedAt,
  topics: topics.map(topic),
  score,
  topic_scores: topicScores,
});

describe('scoresByTopic', () => {
  it("charts each topic's own score in a multi-topic interview", () => {
    const interviews = [
      interview('2026-01-02', ['a', 'b'], 70, [
        { topic_id: 'a', score: 90 },
        { topic_id: 'b', score: 50 },
      ]),
      interview('2026-01-01', ['a'], 60, [{ topic_id: 'a', score: 60 }]),
      interview('2026-01-03', ['b'], 0, [], 'abandoned'),
    ];
    expect(scoresByTopic(interviews).map((trend) => [trend.topic.topic_id, trend.scores])).toEqual([
      ['a', [60, 90]],
      ['b', [50]],
    ]);
  });

  it('falls back to the interview score for a single-topic interview without topic scores', () => {
    expect(scoresByTopic([interview('2026-01-01', ['a'], 75)])[0].scores).toEqual([75]);
    expect(scoresByTopic([interview('2026-01-01', ['a', 'b'], 75)])).toEqual([]);
  });
});
