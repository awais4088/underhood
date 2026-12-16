import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const ALL_CONCEPTS = 'all';

// Filters interview history by concept. value is a topic id, or null for all concepts.
export function InterviewHistoryFilter({ concepts, value, onChange }) {
  return (
    <Select
      value={value ?? ALL_CONCEPTS}
      onValueChange={(selected) => onChange(selected === ALL_CONCEPTS ? null : selected)}
    >
      <SelectTrigger className="w-56" aria-label="Filter by concept">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_CONCEPTS}>All concepts</SelectItem>
        {concepts.map((concept) => (
          <SelectItem key={concept.topic_id} value={concept.topic_id}>
            {concept.title}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
