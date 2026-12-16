import { useId } from 'react';
import { cn } from '@/lib/utils';

// The Underhood mark: a "U" with its hood lifted, and a cursor inside (the code under the hood).
// Same artwork as public/favicon.svg; keep the two in sync.
export function LogoMark({ className, title }) {
  const gradientId = useId();
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn('size-7 shrink-0', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1e293b" />
          <stop offset="1" stopColor="#0b1120" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${gradientId})`} />
      <path
        d="M16.5 20 Q27 10.5 46.5 12.5"
        stroke="#e2e8f0"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M19 25 V36 a13 13 0 0 0 26 0 V25"
        stroke="#f8fafc"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <rect x="28.5" y="30" width="7" height="11" rx="1.6" fill="#2dd4bf" />
    </svg>
  );
}
