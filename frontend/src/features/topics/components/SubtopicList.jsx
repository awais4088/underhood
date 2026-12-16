export function SubtopicList({ subtopics }) {
  return (
    <div>
      <h2 className="mb-2 text-sm font-medium text-muted-foreground">What this topic covers</h2>
      <ul className="list-inside list-disc space-y-1 text-sm">
        {subtopics.map((subtopic) => (
          <li key={subtopic}>{subtopic}</li>
        ))}
      </ul>
    </div>
  );
}
