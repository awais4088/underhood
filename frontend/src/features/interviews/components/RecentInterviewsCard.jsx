import { Link } from 'react-router-dom';
import { ScoreBadge } from '@/components/common/ScoreBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/format';
import { routes } from '@/lib/routes';

export function RecentInterviewsCard({ languageId, interviews }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent interviews</CardTitle>
      </CardHeader>
      <CardContent>
        {interviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">No completed interviews yet.</p>
        ) : (
          <ul className="space-y-2">
            {interviews.map((interview) => (
              <li key={interview.id}>
                <Link
                  to={routes.interview(languageId, interview.id)}
                  className="flex items-center justify-between gap-2 hover:underline"
                >
                  <span className="min-w-0">
                    <span className="block truncate">
                      {interview.topics.map((topic) => topic.title).join(', ')}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(interview.completed_at)}
                    </span>
                  </span>
                  <ScoreBadge score={interview.score} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      <CardFooter>
        <Button asChild variant="outline" size="sm">
          <Link to={routes.interviewCenter(languageId)}>Open Interview Center</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
