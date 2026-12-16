import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMentor } from '../hooks';

// Wraps text (a lesson) so that selecting part of it shows a small "Ask mentor" button above the
// selection, which opens the mentor with the selection quoted in the message box.
export function SelectionAskMentor({ children, className }) {
  const containerRef = useRef(null);
  const [selection, setSelection] = useState(null);
  const { askAbout } = useMentor();

  useEffect(() => {
    function handleSelectionChange() {
      const container = containerRef.current;
      const current = document.getSelection();
      const text = current?.toString().trim();
      const isInside =
        container &&
        current?.rangeCount &&
        container.contains(current.anchorNode) &&
        container.contains(current.focusNode);
      if (!text || !isInside) {
        setSelection(null);
        return;
      }
      const rect = current.getRangeAt(0).getBoundingClientRect();
      const box = container.getBoundingClientRect();
      setSelection({
        text,
        top: rect.top - box.top - 44,
        left: Math.min(Math.max(rect.left - box.left + rect.width / 2, 60), box.width - 60),
      });
    }
    document.addEventListener('selectionchange', handleSelectionChange);
    return () => document.removeEventListener('selectionchange', handleSelectionChange);
  }, []);

  function ask() {
    askAbout(selection.text);
    document.getSelection()?.removeAllRanges();
    setSelection(null);
  }

  return (
    <div ref={containerRef} className={className} style={{ position: 'relative' }}>
      {children}
      {selection && (
        <Button
          size="sm"
          className="absolute z-20 -translate-x-1/2 bg-track text-track-foreground shadow-lg hover:bg-track/90"
          style={{ top: Math.max(selection.top, -8), left: selection.left }}
          // Keep the selection when the button is pressed.
          onMouseDown={(event) => event.preventDefault()}
          onClick={ask}
        >
          <Sparkles aria-hidden /> Ask mentor
        </Button>
      )}
    </div>
  );
}
