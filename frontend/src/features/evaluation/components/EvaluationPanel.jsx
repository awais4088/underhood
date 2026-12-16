import { Info } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatPercent } from '@/lib/format';
import { CATEGORY_LABELS } from '../constants';

const formatWeight = (weight) => `${Math.round(weight * 100)}%`;

// How the overall evaluation is built: every category's score, weight and contribution, so the score
// is explainable. The overall score itself is shown by OverallScore.
export function EvaluationPanel({ evaluation }) {
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle className="flex items-center gap-2 text-base">
          How your evaluation is calculated
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" className="rounded-sm text-muted-foreground hover:text-foreground">
                <Info className="size-4" aria-hidden />
                <span className="sr-only">Method</span>
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-sm">{evaluation.method}</TooltipContent>
          </Tooltip>
        </CardTitle>
        <CardDescription>
          {evaluation.provisional && evaluation.reasons.length > 0
            ? `Provisional: ${evaluation.reasons.join(' ')}`
            : 'Built only from completed assessments, interviews and coding challenges.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-4">
        <Table className="text-sm">
          <TableHeader>
            <TableRow>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Score</TableHead>
              <TableHead className="text-right">Weight</TableHead>
              <TableHead className="text-right">Applied</TableHead>
              <TableHead className="text-right">Contribution</TableHead>
              <TableHead className="text-right">Topics</TableHead>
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
                  {category.concepts_evaluated}
                  <span className="text-muted-foreground"> ({category.attempts} attempts)</span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
