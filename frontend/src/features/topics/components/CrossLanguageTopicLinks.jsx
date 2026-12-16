import { Link } from 'react-router-dom';
import { Languages } from 'lucide-react';
import { routes } from '@/lib/routes';

// Links to the same topic in other tracks. `equivalents` comes from the topic payload and is only
// filled for sections that are aligned across languages (e.g. OOP, DSA).
export function CrossLanguageTopicLinks({ equivalents }) {
  if (equivalents.length === 0) return null;
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {equivalents.map((equivalent) => (
        <Link
          key={equivalent.language_id}
          to={routes.topic(equivalent.language_id, equivalent.topic_id)}
          className="flex items-center gap-1 text-track-ink underline-offset-2 hover:underline"
        >
          <Languages className="size-3.5" aria-hidden /> Same topic in {equivalent.language_name}
        </Link>
      ))}
    </span>
  );
}
