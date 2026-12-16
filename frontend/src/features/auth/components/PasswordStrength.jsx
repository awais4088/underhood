import { cn } from '@/lib/utils';
import { PASSWORD_STRENGTH } from '../constants';
import { passwordStrength } from '../utils';

const BAR_COUNT = 3;

// Three bars and a hint under the sign-up password. Brand color only; never red.
export function PasswordStrength({ id, password }) {
  const strength = PASSWORD_STRENGTH[passwordStrength(password)];
  return (
    <div id={id} className="space-y-1.5" aria-live="polite">
      <div className="flex gap-1.5" aria-hidden>
        {Array.from({ length: BAR_COUNT }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-1 flex-1 rounded-full bg-muted transition-colors',
              index < strength.level && 'bg-brand',
            )}
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{strength.label}</p>
    </div>
  );
}
