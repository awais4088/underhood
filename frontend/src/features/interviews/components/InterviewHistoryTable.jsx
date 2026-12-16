import { Link } from 'react-router-dom';
import { AttemptStatusBadge } from '@/components/common/AttemptStatusBadge';
import { ScoreBadge } from '@/components/common/ScoreBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useLanguageSummary } from '@/features/languages/hooks';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { READINESS_LABELS, READINESS_TONES } from '../constants';

// Interviews, newest first: date (opens the interview), topics, status, verdict and score. Stopped
// interviews are muted and say that they don't count. Scrolls sideways on narrow screens.
export function InterviewHistoryTable({ languageId, interviews }) {
  const { data: language } = useLanguageSummary(languageId);
  if (interviews.length === 0) {
    return <p className="text-sm text-muted-foreground">No interviews yet.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Topics</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Verdict</TableHead>
            <TableHead className="text-right">Score</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {interviews.map((interview) => {
            const isStopped = interview.status === ATTEMPT_STATUS.ABANDONED;
            return (
              <TableRow key={interview.id} className={cn(isStopped && 'text-muted-foreground')}>
                <TableCell className="whitespace-nowrap">
                  <Link to={routes.interview(languageId, interview.id)} className="hover:underline">
                    {formatDate(interview.created_at)}
                  </Link>
                </TableCell>
                <TableCell className="max-w-xs truncate">
                  {interview.topics.map((topic) => topic.title).join(', ')}
                </TableCell>
                <TableCell>
                  <AttemptStatusBadge status={interview.status} />
                  {isStopped && <span className="block text-xs">Ended without scoring</span>}
                </TableCell>
                <TableCell>
                  {interview.readiness && (
                    <StatusBadge tone={READINESS_TONES[interview.readiness]}>
                      {READINESS_LABELS[interview.readiness] ?? interview.readiness}
                    </StatusBadge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <ScoreBadge score={interview.score} goodScore={language?.interview_ready_threshold} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
