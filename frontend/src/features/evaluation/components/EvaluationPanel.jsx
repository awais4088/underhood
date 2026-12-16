import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatPercent } from '@/lib/format';
import { CATEGORY_LABELS } from '../constants';
import { OverallScore } from './OverallScore';

const formatWeight = (weight) => `${Math.round(weight * 100)}%`;

// The language evaluation with every category's contribution shown, so the score is explainable.
export function EvaluationPanel({ evaluation }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Language evaluation</CardTitle>
        <CardDescription>
          Built only from completed assessments, interviews and coding challenges.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <OverallScore evaluation={evaluation} />
        {evaluation.provisional && evaluation.reasons.length > 0 && (
          <ul className="list-inside list-disc text-sm text-muted-foreground">
            {evaluation.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        )}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Score</TableHead>
              <TableHead className="text-right">Weight</TableHead>
              <TableHead className="text-right">Applied weight</TableHead>
              <TableHead className="text-right">Contribution</TableHead>
              <TableHead className="text-right">Concepts</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {evaluation.categories.map((category) => (
              <TableRow key={category.category}>
                <TableCell>{CATEGORY_LABELS[category.category] ?? category.category}</TableCell>
                <TableCell className="text-right tabular-nums">{formatPercent(category.score)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatWeight(category.weight)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {category.score === null ? 'Not counted' : formatWeight(category.effective_weight)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {category.score === null ? '—' : `${category.contribution.toFixed(1)} pts`}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {category.concepts_evaluated} ({category.attempts} attempts)
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-xs text-muted-foreground">{evaluation.method}</p>
      </CardContent>
    </Card>
  );
}
