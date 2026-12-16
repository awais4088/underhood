import { useCallback, useEffect } from 'react';

const speechSynthesis = typeof window !== 'undefined' ? window.speechSynthesis : null;

// Reads text aloud. Code blocks are replaced with a short note instead of being read out.
export function useSpeechSynthesis() {
  const speak = useCallback((text) => {
    if (!speechSynthesis) return;
    speechSynthesis.cancel();
    const spokenText = text.replace(/```[\s\S]*?```/g, ' (see the code on screen) ').replace(/[`*_#>]/g, '');
    speechSynthesis.speak(new SpeechSynthesisUtterance(spokenText));
  }, []);

  const cancel = useCallback(() => speechSynthesis?.cancel(), []);

  useEffect(() => () => speechSynthesis?.cancel(), []);

  return { isSupported: Boolean(speechSynthesis), speak, cancel };
}
