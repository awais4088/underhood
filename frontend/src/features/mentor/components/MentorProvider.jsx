import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { MENTOR_SHORTCUT_KEY } from '../constants';
import { MentorContext } from '../hooks';
import { conversationKey, getDraft, setDraft } from '../store';
import { isTypingTarget, quoteIntoDraft } from '../utils';
import { MentorLauncher } from './MentorLauncher';

// The chat (with the Markdown renderer) loads the first time the mentor opens, keeping it out of the
// main bundle.
const MentorSheet = lazy(() => import('./MentorSheet').then((module) => ({ default: module.MentorSheet })));

// The mentor on every track page: a floating "Ask mentor" button, the keyboard shortcuts ("/" outside
// text fields, Ctrl/Cmd+J) and the slide-over chat. The conversation belongs to the current topic, or is
// a general one for the track on pages without a topic.
export function MentorProvider({ language, topicId, children }) {
  const [isOpen, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  if (isOpen && !hasOpened) setHasOpened(true);
  const [compareWithLanguageId, setCompareWithLanguageId] = useState(null);
  const key = conversationKey(language.id, topicId);

  const openMentor = useCallback(() => setOpen(true), []);
  const askAbout = useCallback(
    (selectedText) => {
      setDraft(key, quoteIntoDraft(getDraft(key), selectedText));
      setOpen(true);
    },
    [key],
  );

  useEffect(() => {
    function handleKeyDown(event) {
      const isToggleShortcut =
        (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === MENTOR_SHORTCUT_KEY;
      const isSlash =
        event.key === '/' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isTypingTarget(event.target);
      if (!isToggleShortcut && !isSlash) return;
      event.preventDefault();
      setOpen((current) => (isSlash ? true : !current));
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const value = useMemo(() => ({ isOpen, openMentor, askAbout }), [isOpen, openMentor, askAbout]);

  return (
    <MentorContext.Provider value={value}>
      {children}
      {!isOpen && <MentorLauncher onOpen={openMentor} />}
      {hasOpened && (
        <Suspense fallback={null}>
          <MentorSheet
            open={isOpen}
            onOpenChange={setOpen}
            language={language}
            topicId={topicId}
            compareWithLanguageId={compareWithLanguageId}
            onCompareWithChange={setCompareWithLanguageId}
          />
        </Suspense>
      )}
    </MentorContext.Provider>
  );
}
