import { Loader2 } from 'lucide-react';
import { BRAND_BUTTON_CLASSES } from '@/components/brand/brandClasses';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// The form's one primary button: full width, disabled with a spinner while sending.
export function SubmitButton({ isPending, pendingLabel, children, disabled, className }) {
  return (
    <Button
      type="submit"
      size="lg"
      disabled={disabled || isPending}
      className={cn('h-11 w-full text-base', BRAND_BUTTON_CLASSES, className)}
    >
      {isPending && <Loader2 className="animate-spin" aria-hidden />}
      {isPending ? pendingLabel : children}
    </Button>
  );
}
