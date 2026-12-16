import { ChevronDown } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatPercent } from '@/lib/format';
import { CATEGORY_LABELS, CATEGORY_SOURCES } from '../constants';
import { WeightExplanation } from './WeightExplanation';

// "How is this calculated?": each category's score, how much it counts for and the points it adds (the
// points add up to the track score), with the scoring method collapsed under "Details".
export function EvaluationPanel({ evaluation }) {
  const missingLabels = evaluation.categories
    .filter((category) => category.score === null)
    .map((category) => CATEGORY_LABELS[category.category] ?? category.category);

  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-base">How is this calculated?</CardTitle>
        <CardDescription>
          Only finished quizzes, interviews and coding challenges count. A category without any yet is left
          out, never counted as 0.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 px-4">
        <div className="overflow-x-auto">
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Your score</TableHead>
                <TableHead>Counts for</TableHead>
                <TableHead className="text-right">Points</TableHead>
                <TableHead className="text-right">Topics</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {evaluation.categories.map((category) => (
                <TableRow key={category.category}>
                  <TableCell>
                    <span className="block font-medium">
                      {CATEGORY_LABELS[category.category] ?? category.category}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {CATEGORY_SOURCES[category.category]}
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatPercent(category.score)}</TableCell>
                  <TableCell className="min-w-48 text-sm whitespace-normal">
                    <WeightExplanation category={category} missingLabels={missingLabels} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {category.score === null ? '—' : category.contribution.toFixed(1)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {category.concepts_evaluated}
                    <span className="block text-xs text-muted-foreground">{category.attempts} attempts</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Collapsible className="group/method">
          <CollapsibleTrigger className="flex items-center gap-1 rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground">
            Details
            <ChevronDown
              className="size-4 transition-transform group-data-[state=open]/method:rotate-180"
              aria-hidden
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-2 pt-2 text-sm text-muted-foreground">
            <p>{evaluation.method}</p>
            <p>
              Coding scores are self-checked: your code runs in your browser and the number of passing tests
              is recorded as reported. Treat them as practice, not proof.
            </p>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}
