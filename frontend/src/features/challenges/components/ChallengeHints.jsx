import { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Reveals hints one at a time.
export function ChallengeHints({ hints }) {
  const [revealedCount, setRevealedCount] = useState(0);
  if (hints.length === 0) return null;

  return (
    <div className="space-y-2">
      {hints.slice(0, revealedCount).map((hint, index) => (
        <p key={index} className="rounded-md bg-muted px-3 py-2 text-sm">
          <span className="font-medium">Hint {index + 1}: </span>
          {hint}
        </p>
      ))}
      {revealedCount < hints.length && (
        <Button variant="ghost" size="sm" onClick={() => setRevealedCount((count) => count + 1)}>
          <Lightbulb /> Show hint {revealedCount + 1} of {hints.length}
        </Button>
      )}
    </div>
  );
}
