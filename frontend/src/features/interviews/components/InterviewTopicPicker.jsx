import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessagesSquare } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { routes } from '@/lib/routes';
import { MAX_TOPICS_PER_INTERVIEW } from '../constants';
import { StartInterviewButton } from './StartInterviewButton';
import { TopicCheckboxList } from './TopicCheckboxList';

// Pick up to MAX_TOPICS_PER_INTERVIEW completed topics for one interview. Topics not interviewed on yet
// ("Ready to interview") come first. Before any topic is complete it points to the next topic instead.
export function InterviewTopicPicker({ language, completedTopics }) {
  const [selectedTopicIds, setSelectedTopicIds] = useState([]);
  const awaitingIds = new Set(language.awaiting_interviews.map((topic) => topic.topic_id));
  const readyFirst = completedTopics.toSorted(
    (first, second) => Number(awaitingIds.has(second.topic_id)) - Number(awaitingIds.has(first.topic_id)),
  );

  if (completedTopics.length === 0) {
    return (
      <EmptyState
        icon={MessagesSquare}
        title="No topics ready yet"
        description="Complete a topic (pass its quiz) and it shows up here for mock interviews."
        action={
          language.next_topic && (
            <Button asChild variant="outline">
              <Link to={routes.topic(language.id, language.next_topic.topic_id)}>
                Continue “{language.next_topic.title}” <ArrowRight aria-hidden />
              </Link>
            </Button>
          )
        }
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Start an interview</CardTitle>
        <CardDescription>
          Choose one completed topic, or up to {MAX_TOPICS_PER_INTERVIEW} for a mixed interview. Each topic is
          scored on its own.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <TopicCheckboxList
          topics={readyFirst}
          awaitingIds={awaitingIds}
          selectedTopicIds={selectedTopicIds}
          onChange={setSelectedTopicIds}
        />
      </CardContent>
      <CardFooter className="flex-wrap justify-between gap-2">
        <span className="text-sm text-muted-foreground">
          {selectedTopicIds.length} of {MAX_TOPICS_PER_INTERVIEW} selected
        </span>
        <StartInterviewButton languageId={language.id} topicIds={selectedTopicIds} />
      </CardFooter>
    </Card>
  );
}
