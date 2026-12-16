import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { routes } from '@/lib/routes';

// Concepts flagged for improvement, with the reasons.
export function WeakConceptsCard({ languageId, concepts }) {
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-base">Needs improvement</CardTitle>
        <CardDescription>Concepts with failed assessments or low interview or coding scores.</CardDescription>
      </CardHeader>
      <CardContent className="px-4">
        {concepts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing flagged right now.</p>
        ) : (
          <ul className="space-y-2">
            {concepts.map((concept) => (
              <li key={concept.topic_id}>
                <Link to={routes.topic(languageId, concept.topic_id)} className="font-medium hover:underline">
                  {concept.title}
                </Link>
                <p className="text-sm text-muted-foreground">{concept.needs_improvement.join(' · ')}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
