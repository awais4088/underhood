import { Link } from 'react-router-dom';
import { ScoreBadge } from '@/components/common/ScoreBadge';
import { AttemptStatusBadge } from '@/components/common/AttemptStatusBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate } from '@/lib/format';
import { routes } from '@/lib/routes';
import { READINESS_LABELS, READINESS_TONES } from '../constants';

export function InterviewHistoryTable({ languageId, interviews }) {
  if (interviews.length === 0) {
    return <p className="text-sm text-muted-foreground">No interviews yet.</p>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Concepts</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Readiness</TableHead>
          <TableHead className="text-right">Score</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {interviews.map((interview) => (
          <TableRow key={interview.id}>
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
            </TableCell>
            <TableCell>
              {interview.readiness ? (
                <StatusBadge tone={READINESS_TONES[interview.readiness]}>
                  {READINESS_LABELS[interview.readiness] ?? interview.readiness}
                </StatusBadge>
              ) : (
                '—'
              )}
            </TableCell>
            <TableCell className="text-right">
              <ScoreBadge score={interview.score} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
