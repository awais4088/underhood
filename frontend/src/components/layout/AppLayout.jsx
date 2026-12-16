import { Outlet } from 'react-router-dom';
import { AiStatusBanner } from '@/features/system/components/AiStatusBanner';
import { AppHeader } from './AppHeader';

// Pages outside a track (home, 404): the app header above a centered column, with the "AI isn't set
// up" notice on top when it applies. Track pages use TrackLayout instead.
export function AppLayout({ children }) {
  return (
    <div className="min-h-svh">
      <AppHeader />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <AiStatusBanner />
        <div>{children ?? <Outlet />}</div>
      </main>
    </div>
  );
}
