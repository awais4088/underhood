import { formatWeight } from '../utils';

// "Counts for" cell: the share of the track score a category counts for and, when categories without
// data (`missingLabels`) make it count more than usual, why.
export function WeightExplanation({ category, missingLabels }) {
  const normal = formatWeight(category.weight);
  if (category.score === null) {
    return <span className="text-muted-foreground">Not counted yet ({normal} normally)</span>;
  }
  const actual = formatWeight(category.effective_weight);
  if (normal === actual || missingLabels.length === 0) return <span>{actual}</span>;
  const missing = missingLabels.join(' and ').toLowerCase();
  return (
    <span>
      {actual}
      <span className="block text-xs text-muted-foreground">
        {normal} normally; {missing} {missingLabels.length > 1 ? 'have' : 'has'} no data yet, so the others
        count more
      </span>
    </span>
  );
}
