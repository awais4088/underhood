import { useEffect, useMemo, useState } from 'react';
import CodeMirror, { EditorView } from '@uiw/react-codemirror';
import { useTheme } from '@/app/ThemeProvider';
import { loadEditorLanguage } from './editorLanguages';

const BASIC_SETUP = { tabSize: 4 };

// Code editor with syntax highlighting chosen by the language's editor mode.
// `label` names the editable area for screen readers.
export function CodeEditor({ value, onChange, mode, label, readOnly = false, minHeight = '240px' }) {
  const { theme } = useTheme();
  const [languageExtension, setLanguageExtension] = useState(null);

  useEffect(() => {
    let isCurrent = true;
    loadEditorLanguage(mode).then((extension) => {
      if (isCurrent) setLanguageExtension(extension);
    });
    return () => {
      isCurrent = false;
    };
  }, [mode]);

  // A new array on every render would make CodeMirror reconfigure the editor on every keystroke.
  const extensions = useMemo(
    () => [
      EditorView.contentAttributes.of({ 'aria-label': label }),
      ...(languageExtension ? [languageExtension] : []),
    ],
    [label, languageExtension],
  );

  return (
    <div className="overflow-hidden rounded-md border">
      <CodeMirror
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        theme={theme === 'dark' ? 'dark' : 'light'}
        minHeight={minHeight}
        extensions={extensions}
        basicSetup={BASIC_SETUP}
      />
    </div>
  );
}
