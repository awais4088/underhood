import { useCallback, useEffect, useRef, useState } from 'react';

const SpeechRecognition =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

// Dictation through the Web Speech API. `isSupported` is false in browsers without it.
export function useSpeechRecognition({ onTranscript, language = 'en-US' } = {}) {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const stopListening = useCallback(() => recognitionRef.current?.stop(), []);

  const startListening = useCallback(() => {
    if (!SpeechRecognition || recognitionRef.current) return;
    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index];
        if (result.isFinal) onTranscriptRef.current?.(result[0].transcript.trim());
      }
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setIsListening(false);
    };
    recognition.onerror = () => recognition.stop();
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [language]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  return { isSupported: Boolean(SpeechRecognition), isListening, startListening, stopListening };
}
