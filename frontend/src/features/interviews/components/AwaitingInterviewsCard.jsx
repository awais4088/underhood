import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { routes } from '@/lib/routes';
import { StartInterviewButton } from './StartInterviewButton';

// Completed concepts that haven't been interviewed on yet.
export function AwaitingInterviewsCard({ languageId, topics }) {
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-base">Awaiting interviews</CardTitle>
        <CardDescription>Passed the assessment, but no interview yet.</CardDescription>
      </CardHeader>
      <CardContent className="px-4">
        {topics.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing waiting.</p>
        ) : (
          <ul className="space-y-2">
            {topics.map((topic) => (
              <li key={topic.topic_id} className="flex items-center justify-between gap-2">
                <Link
                  to={routes.topic(languageId, topic.topic_id)}
                  className="min-w-0 truncate hover:underline"
                >
                  {topic.title}
                </Link>
                <StartInterviewButton
                  languageId={languageId}
                  topicIds={[topic.topic_id]}
                  size="sm"
                  label="Start"
                />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
