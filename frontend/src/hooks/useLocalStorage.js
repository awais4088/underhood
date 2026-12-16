import { useCallback, useState } from 'react';

// useState that persists to localStorage under `key`.
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored === null ? initialValue : JSON.parse(stored);
    } catch {
      return initialValue;
    }
  });

  const setStoredValue = useCallback(
    (nextValue) => {
      setValue((previous) => {
        const resolved = typeof nextValue === 'function' ? nextValue(previous) : nextValue;
        try {
          localStorage.setItem(key, JSON.stringify(resolved));
        } catch {
          /* storage unavailable: keep the in-memory value */
        }
        return resolved;
      });
    },
    [key],
  );

  return [value, setStoredValue];
}
