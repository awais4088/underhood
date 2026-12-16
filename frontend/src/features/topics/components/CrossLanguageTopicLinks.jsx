import { Link } from 'react-router-dom';
import { Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';

// Links to the same topic in other tracks. `equivalents` comes from the topic payload and is only
// filled for sections that are aligned across languages (e.g. OOP, DSA).
export function CrossLanguageTopicLinks({ equivalents }) {
  if (equivalents.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {equivalents.map((equivalent) => (
        <Button key={equivalent.language_id} asChild variant="outline" size="sm">
          <Link to={routes.topic(equivalent.language_id, equivalent.topic_id)}>
            <Languages /> See this topic in {equivalent.language_name}
          </Link>
        </Button>
      ))}
    </div>
  );
}
