import { Link } from 'react-router-dom';
import { Checkbox } from '@/components/ui/checkbox';
import { routes } from '@/lib/routes';

// "I agree to the Terms of Service and Privacy Policy" (required to sign up). The links open in a new
// tab, so the form keeps what was typed.
export function TermsCheckbox({ checked, onCheckedChange }) {
  return (
    <div className="flex items-start gap-3">
      <Checkbox
        id="signup-terms"
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        className="mt-0.5 data-[state=checked]:border-brand data-[state=checked]:bg-brand data-[state=checked]:text-brand-foreground"
        aria-required
      />
      <label htmlFor="signup-terms" className="text-sm leading-snug text-muted-foreground">
        I agree to the <PolicyLink to={routes.terms()}>Terms of Service</PolicyLink> and{' '}
        <PolicyLink to={routes.privacy()}>Privacy Policy</PolicyLink>
      </label>
    </div>
  );
}

function PolicyLink({ to, children }) {
  return (
    <Link
      to={to}
      target="_blank"
      rel="noopener"
      className="font-medium text-foreground underline underline-offset-4 hover:text-brand-ink"
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </Link>
  );
}
