import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CATEGORY_LABELS } from '@/features/evaluation/constants';
import { formatPercent } from '@/lib/format';
import { routes } from '@/lib/routes';

const categoryScore = (language, category) =>
  language.evaluation.categories.find((item) => item.category === category)?.score ?? null;

// Side-by-side numbers for every track.
export function LanguageComparisonTable({ languages }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>All tracks at a glance</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Track</TableHead>
              <TableHead className="text-right">Progress</TableHead>
              <TableHead className="text-right">Topics</TableHead>
              {Object.entries(CATEGORY_LABELS).map(([category, label]) => (
                <TableHead key={category} className="text-right">
                  {label}
                </TableHead>
              ))}
              <TableHead className="text-right">Overall</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {languages.map((language) => (
              <TableRow key={language.id}>
                <TableCell>
                  <Link
                    to={routes.track(language.id)}
                    className="flex items-center gap-2 font-medium hover:underline"
                  >
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: language.color }}
                      aria-hidden
                    />
                    {language.track_name}
                  </Link>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatPercent(language.progress_percent)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {language.completed_topics}/{language.total_topics}
                </TableCell>
                {Object.keys(CATEGORY_LABELS).map((category) => (
                  <TableCell key={category} className="text-right tabular-nums">
                    {formatPercent(categoryScore(language, category))}
                  </TableCell>
                ))}
                <TableCell className="text-right tabular-nums">
                  {formatPercent(language.evaluation.overall)}
                  {language.evaluation.overall !== null && language.evaluation.provisional && '*'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="mt-2 text-xs text-muted-foreground">* Provisional: not enough evaluations yet.</p>
      </CardContent>
    </Card>
  );
}
