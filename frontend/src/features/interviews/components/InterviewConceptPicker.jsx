import { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { MAX_CONCEPTS_PER_INTERVIEW } from '../constants';
import { StartInterviewButton } from './StartInterviewButton';

// Pick up to MAX_CONCEPTS_PER_INTERVIEW completed concepts for one practice interview.
export function InterviewConceptPicker({ languageId, completedConcepts }) {
  const [selectedTopicIds, setSelectedTopicIds] = useState([]);
  const isFull = selectedTopicIds.length >= MAX_CONCEPTS_PER_INTERVIEW;

  function toggleTopic(topicId, isChecked) {
    setSelectedTopicIds((current) =>
      isChecked ? [...current, topicId] : current.filter((selectedId) => selectedId !== topicId),
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Start an interview</CardTitle>
        <CardDescription>
          Choose one completed concept, or up to {MAX_CONCEPTS_PER_INTERVIEW} for a mixed practice interview.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {completedConcepts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Pass a topic's assessment to unlock interviews on that concept.
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {completedConcepts.map((concept) => {
              const isChecked = selectedTopicIds.includes(concept.topic_id);
              const checkboxId = `concept-${concept.topic_id}`;
              return (
                <li key={concept.topic_id} className="flex items-center gap-2">
                  <Checkbox
                    id={checkboxId}
                    checked={isChecked}
                    disabled={!isChecked && isFull}
                    onCheckedChange={(checked) => toggleTopic(concept.topic_id, checked === true)}
                  />
                  <Label htmlFor={checkboxId} className="font-normal">
                    {concept.title}
                    <span className="text-xs text-muted-foreground">({concept.module_title})</span>
                  </Label>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
      <CardFooter className="justify-between gap-2">
        <span className="text-sm text-muted-foreground">
          {selectedTopicIds.length}/{MAX_CONCEPTS_PER_INTERVIEW} selected
        </span>
        <StartInterviewButton languageId={languageId} topicIds={selectedTopicIds} />
      </CardFooter>
    </Card>
  );
}
