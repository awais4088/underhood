import { StatusBadge } from '@/components/common/StatusBadge';
import { ScoreBadge } from '@/components/common/ScoreBadge';
import { useLanguageSummary } from '@/features/languages/hooks';
import { formatPercent } from '@/lib/format';
import { READINESS_LABELS, READINESS_TONES } from '../constants';

// What the score means for the topic: "80% makes “Closures” interview-ready."
function verdictSentence(interview, readyMark) {
  if (readyMark === undefined) return 'Interview report';
  const mark = formatPercent(readyMark);
  if (interview.topics.length > 1)
    return `${mark} makes a topic interview-ready. Each topic's own score is below.`;
  const title = `“${interview.topics[0]?.title}”`;
  return interview.evaluation.overall_score >= readyMark
    ? `${title} is interview-ready: you scored ${mark} or more.`
    : `${mark} makes ${title} interview-ready.`;
}

// Top of an interview report: score, verdict (Strong / Close / Keep practicing), what the score means for
// the topic, the evaluator's summary and, for a mixed interview, each topic's own score.
export function InterviewVerdict({ ref, interview }) {
  const { evaluation, language_id: languageId } = interview;
  const { data: language } = useLanguageSummary(languageId);
  const readyMark = language?.interview_ready_threshold;
  const topicTitleById = Object.fromEntries(interview.topics.map((topic) => [topic.topic_id, topic.title]));

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby="interview-verdict-heading"
      className="space-y-3 rounded-xl border bg-card p-5 outline-none"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-4xl font-semibold tabular-nums">{formatPercent(evaluation.overall_score)}</span>
        <StatusBadge tone={READINESS_TONES[evaluation.readiness]}>
          {READINESS_LABELS[evaluation.readiness] ?? evaluation.readiness}
        </StatusBadge>
      </div>
      <h2 id="interview-verdict-heading" className="text-lg font-semibold">
        {verdictSentence(interview, readyMark)}
      </h2>
      <p className="text-muted-foreground">{evaluation.summary}</p>
      {evaluation.topic_scores.length > 1 && (
        <div className="flex flex-wrap gap-2" aria-label="Score per topic">
          {evaluation.topic_scores.map((topicScore, index) => (
            <ScoreBadge
              key={index}
              label={topicTitleById[topicScore.topic_id] ?? topicScore.topic_id}
              score={topicScore.score}
              goodScore={readyMark}
            />
          ))}
        </div>
      )}
    </section>
  );
}
