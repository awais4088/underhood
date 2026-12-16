import { APP_NAME } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { LogoMark } from './LogoMark';

// Mark + wordmark. The wordmark hides on small screens unless `alwaysShowName` is set.
export function Logo({ className, alwaysShowName = false }) {
  return (
    <span className={cn('flex items-center gap-2', className)}>
      <LogoMark />
      <span className={cn('font-semibold tracking-tight', !alwaysShowName && 'hidden sm:inline')}>
        {APP_NAME}
      </span>
    </span>
  );
}
