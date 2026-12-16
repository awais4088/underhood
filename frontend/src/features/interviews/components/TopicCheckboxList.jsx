import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { MAX_TOPICS_PER_INTERVIEW } from '../constants';

// Checkboxes for picking interview topics; topics in `awaitingIds` are marked "Ready to interview".
export function TopicCheckboxList({ topics, awaitingIds, selectedTopicIds, onChange }) {
  const isFull = selectedTopicIds.length >= MAX_TOPICS_PER_INTERVIEW;

  function toggleTopic(topicId, isChecked) {
    onChange(isChecked ? [...selectedTopicIds, topicId] : selectedTopicIds.filter((id) => id !== topicId));
  }

  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {topics.map((topic) => {
        const isChecked = selectedTopicIds.includes(topic.topic_id);
        const checkboxId = `interview-topic-${topic.topic_id}`;
        return (
          <li key={topic.topic_id} className="flex items-start gap-2">
            <Checkbox
              id={checkboxId}
              checked={isChecked}
              disabled={!isChecked && isFull}
              onCheckedChange={(checked) => toggleTopic(topic.topic_id, checked === true)}
              className="mt-0.5"
            />
            <Label htmlFor={checkboxId} className="flex-col items-start gap-0 font-normal leading-snug">
              <span>{topic.title}</span>
              <span className="text-xs text-muted-foreground">
                {awaitingIds.has(topic.topic_id) ? 'Ready to interview · ' : ''}
                {topic.module_title ?? ''}
              </span>
            </Label>
          </li>
        );
      })}
    </ul>
  );
}
