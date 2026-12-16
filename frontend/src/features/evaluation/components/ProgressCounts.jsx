// Where a track stands, in one line of counts: topics complete, read and interview-ready.
export function ProgressCounts({ language }) {
  const items = [
    { label: 'topics complete', value: `${language.completed_topics} of ${language.total_topics}` },
    { label: 'lessons read', value: language.learned_topics },
    { label: 'interview-ready', value: language.readiness.interview_ready },
  ];
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline gap-1.5">
          <dt className="order-last text-muted-foreground">{item.label}</dt>
          <dd className="font-medium tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
