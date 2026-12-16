import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const ALL_TOPICS = 'all';

// Filters interview history by topic. value is a topic id, or null for all topics.
export function InterviewHistoryFilter({ topics, value, onChange }) {
  return (
    <Select
      value={value ?? ALL_TOPICS}
      onValueChange={(selected) => onChange(selected === ALL_TOPICS ? null : selected)}
    >
      <SelectTrigger className="w-56 max-w-full" aria-label="Filter by topic">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_TOPICS}>All topics</SelectItem>
        {topics.map((topic) => (
          <SelectItem key={topic.topic_id} value={topic.topic_id}>
            {topic.title}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
