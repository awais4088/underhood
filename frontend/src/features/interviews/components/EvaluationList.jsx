import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// A titled list of strings from the interview evaluation (strengths, weaknesses...).
export function EvaluationList({ title, items, emptyText = 'None noted.' }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          <ul className="list-inside list-disc space-y-1 text-sm">
            {items.map((item, index) => (
              // AI-written items can repeat, so the position is the only stable key.
              <li key={index}>{item}</li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
