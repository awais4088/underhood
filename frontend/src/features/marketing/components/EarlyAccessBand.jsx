import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BRAND_BUTTON_CLASSES } from '@/components/brand/brandClasses';
import { LogoMark } from '@/components/brand/LogoMark';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { EARLY_ACCESS } from '../constants';

// "Free while in early access" with the main call to action, on the brand's dark panel in both themes.
export function EarlyAccessBand() {
  return (
    <section aria-labelledby="early-access-heading" className="px-4 py-20 sm:px-6 sm:py-24">
      <div className="relative isolate mx-auto max-w-5xl overflow-hidden rounded-3xl bg-brand-deep px-6 py-14 text-center text-slate-50 shadow-2xl ring-1 ring-white/10 sm:px-12">
        <div
          aria-hidden
          className="absolute -top-24 left-1/2 -z-10 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-brand/30 blur-3xl"
        />
        <LogoMark className="mx-auto size-12 ring-1 ring-white/10" />
        <h2 id="early-access-heading" className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">
          {EARLY_ACCESS.title}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-pretty text-slate-300">{EARLY_ACCESS.text}</p>
        <Button asChild size="lg" className={cn('mt-8 h-12 px-7 text-base', BRAND_BUTTON_CLASSES)}>
          <Link to={routes.signup()}>
            Start free <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
    </section>
  );
}
