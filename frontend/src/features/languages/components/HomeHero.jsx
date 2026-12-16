import { HomeFirstTrackCta } from './HomeFirstTrackCta';
import { HomeSummary } from './HomeSummary';

const greetingFor = (hour) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening');

// The band at the top of Home: a soft brand gradient over a faint grid, the greeting, one line, and on
// the right either the learner's real progress summary or, for a brand-new learner, where to start.
export function HomeHero({ name, tracks, isNewLearner, children }) {
  const firstName = (name ?? '').trim().split(/\s+/)[0];

  return (
    <section aria-labelledby="home-heading" className="relative isolate overflow-hidden border-b">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_60%_90%_at_20%_0%,black,transparent)] bg-[size:44px_44px] opacity-70" />
        <div className="absolute -top-40 -left-24 h-[26rem] w-[46rem] rounded-full bg-brand/20 blur-3xl dark:bg-brand/12" />
        <div className="absolute -right-24 -bottom-48 size-[26rem] rounded-full bg-sky-400/10 blur-3xl" />
      </div>
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="space-y-3 motion-safe:animate-rise">
          <h1 id="home-heading" className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            {greetingFor(new Date().getHours())}
            {firstName && <span className="text-brand-ink">, {firstName}</span>}
          </h1>
          <p className="max-w-xl text-lg text-pretty text-muted-foreground">
            {isNewLearner
              ? 'Welcome to Underhood. Pick a track and start with its first topic.'
              : 'Pick up where you left off, or go deeper in another track.'}
          </p>
          {children}
        </div>
        {tracks && (isNewLearner ? <HomeFirstTrackCta tracks={tracks} /> : <HomeSummary tracks={tracks} />)}
      </div>
    </section>
  );
}
