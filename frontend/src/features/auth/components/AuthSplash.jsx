import { LogoMark } from '@/components/brand/LogoMark';

// Shown for the moment the saved session is being restored on page load.
export function AuthSplash() {
  return (
    <div className="flex min-h-svh items-center justify-center" role="status">
      <LogoMark className="size-10 motion-safe:animate-pulse" />
      <span className="sr-only">Loading Underhood…</span>
    </div>
  );
}
