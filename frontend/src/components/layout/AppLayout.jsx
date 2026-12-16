import { Outlet, useMatches } from 'react-router-dom';
import { AiStatusBanner } from '@/features/system/components/AiStatusBanner';
import { AppHeader } from './AppHeader';

// Pages outside a track (Home, Settings, 404): the app header above a centered column, with the "AI isn't
// set up" notice on top when it applies. A route with `handle: { fullBleed: true }` (Home) lays out its
// own width and places the notice itself. Track pages use TrackLayout instead.
export function AppLayout({ children }) {
  const isFullBleed = useMatches().some((match) => match.handle?.fullBleed);

  return (
    <div className="min-h-svh">
      <AppHeader />
      {isFullBleed ? (
        <main>{children ?? <Outlet />}</main>
      ) : (
        <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
          <AiStatusBanner />
          <div>{children ?? <Outlet />}</div>
        </main>
      )}
    </div>
  );
}
