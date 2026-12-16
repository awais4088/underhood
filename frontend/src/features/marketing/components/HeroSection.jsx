import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { LogoMark } from '@/components/brand/LogoMark';
import { BRAND_BUTTON_CLASSES } from '@/components/brand/brandClasses';
import { Button } from '@/components/ui/button';
import { groupTracksByKind } from '@/features/languages/utils';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { HERO_EYEBROW, HERO_NOTE, heroSubhead, PUNCH_LINE, SECTION_IDS } from '../constants';
import { HeroBackdrop } from './HeroBackdrop';
import { ProductPreview } from './ProductPreview';

// The first screen: the brand line, the punch line (the outcome), one sentence on how (naming the live
// tracks), "Start free" and a product visual drawn in code.
export function HeroSection({ tracks }) {
  return (
    <section aria-labelledby="hero-heading" className="relative isolate overflow-hidden">
      <HeroBackdrop tracks={tracks} />
      <div className="mx-auto max-w-6xl px-4 pt-16 pb-20 sm:px-6 sm:pt-24 lg:pb-28">
        <div className="mx-auto max-w-5xl text-center motion-safe:animate-rise">
          <p className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-brand/40 bg-brand/10 py-1 pr-3.5 pl-1.5 text-sm font-medium text-brand-ink">
            <LogoMark className="size-5 rounded-md" /> {HERO_EYEBROW}
          </p>
          <h1
            id="hero-heading"
            className="text-[2.6rem] leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl"
          >
            <span className="block">{PUNCH_LINE.lead}</span>{' '}
            <span className="block bg-gradient-to-r from-brand-ink via-sky-600 to-brand-ink bg-clip-text text-transparent dark:via-sky-300">
              {PUNCH_LINE.follow}
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-pretty text-muted-foreground sm:text-xl">
            {heroSubhead(
              groupTracksByKind(tracks ?? []).flatMap((group) => group.tracks.map((track) => track.name)),
            )}
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className={cn('h-12 w-full px-7 text-base sm:w-auto', BRAND_BUTTON_CLASSES)}
            >
              <Link to={routes.signup()}>
                Start free <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 w-full px-7 text-base sm:w-auto">
              <a href={`#${SECTION_IDS.personalPath}`}>
                See how it works <ArrowDown aria-hidden />
              </a>
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{HERO_NOTE}</p>
        </div>
        <ProductPreview track={tracks?.find((track) => track.kind === 'language') ?? tracks?.[0]} />
      </div>
    </section>
  );
}
