// Maps a language's `editor.mode` (from the backend) to a CodeMirror language extension.
// Extensions are loaded on demand. Unknown modes fall back to a plain-text editor.
const EDITOR_LANGUAGE_LOADERS = {
  javascript: () => import('@codemirror/lang-javascript').then((module) => module.javascript()),
  python: () => import('@codemirror/lang-python').then((module) => module.python()),
};

export async function loadEditorLanguage(mode) {
  const load = EDITOR_LANGUAGE_LOADERS[mode];
  return load ? load() : null;
}
