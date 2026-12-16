import { useEffect, useRef } from 'react';

const SHAKE_KEYFRAMES = [
  { transform: 'translateX(0)' },
  { transform: 'translateX(-6px)' },
  { transform: 'translateX(6px)' },
  { transform: 'translateX(-4px)' },
  { transform: 'translateX(4px)' },
  { transform: 'translateX(-2px)' },
  { transform: 'translateX(0)' },
];

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

// Shakes the element each time `signal` grows past the last value it shook for (a counter the form bumps
// on every failed submit). Pass 0 when the field is fine. A signal that only comes back (the error
// reappears while typing) does not shake again. Skipped for reduced-motion users. Returns the ref.
export function useShake(signal) {
  const ref = useRef(null);
  const lastShaken = useRef(0);

  useEffect(() => {
    const element = ref.current;
    if (!signal || signal <= lastShaken.current) return;
    lastShaken.current = signal;
    if (!element || typeof element.animate !== 'function' || prefersReducedMotion()) return;
    element.animate(SHAKE_KEYFRAMES, { duration: 420, easing: 'ease-in-out' });
  }, [signal]);

  return ref;
}
