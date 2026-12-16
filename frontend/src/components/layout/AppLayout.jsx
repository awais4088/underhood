import { Outlet } from 'react-router-dom';
import { AppHeader } from './AppHeader';

// Pages outside a track (the dashboard, 404): the app header above a centered column.
// Track pages use TrackLayout instead.
export function AppLayout({ children }) {
  return (
    <div className="min-h-svh">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">{children ?? <Outlet />}</main>
    </div>
  );
}
