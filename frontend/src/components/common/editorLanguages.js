// Maps an editor mode (a track's `editor.mode`, or a practice task's `answer_syntax`) to a CodeMirror
// language extension. Extensions are loaded on demand. Unknown modes fall back to a plain-text editor.
// Configuration and shell syntaxes use CodeMirror's small legacy stream modes.
const legacyMode = (load) => () =>
  Promise.all([import('@codemirror/language'), load()]).then(([{ StreamLanguage }, mode]) =>
    StreamLanguage.define(mode),
  );

const loadShell = legacyMode(() => import('@codemirror/legacy-modes/mode/shell').then((m) => m.shell));
const loadYaml = legacyMode(() => import('@codemirror/legacy-modes/mode/yaml').then((m) => m.yaml));
const loadJson = legacyMode(() => import('@codemirror/legacy-modes/mode/javascript').then((m) => m.json));
const loadIni = legacyMode(() =>
  import('@codemirror/legacy-modes/mode/properties').then((m) => m.properties),
);

const EDITOR_LANGUAGE_LOADERS = {
  javascript: () => import('@codemirror/lang-javascript').then((module) => module.javascript()),
  python: () => import('@codemirror/lang-python').then((module) => module.python()),
  sql: () => import('@codemirror/lang-sql').then((module) => module.sql({ dialect: module.PostgreSQL })),
  yaml: loadYaml,
  yml: loadYaml,
  json: loadJson,
  shell: loadShell,
  bash: loadShell,
  sh: loadShell,
  dockerfile: legacyMode(() => import('@codemirror/legacy-modes/mode/dockerfile').then((m) => m.dockerFile)),
  nginx: legacyMode(() => import('@codemirror/legacy-modes/mode/nginx').then((m) => m.nginx)),
  toml: legacyMode(() => import('@codemirror/legacy-modes/mode/toml').then((m) => m.toml)),
  ini: loadIni,
  properties: loadIni,
};

// Aliases written by the AI for an answer's syntax (e.g. "docker", "postgresql") -> a mode above.
const MODE_ALIASES = { docker: 'dockerfile', postgresql: 'sql', postgres: 'sql', zsh: 'shell', hcl: 'toml' };

export const resolveEditorMode = (mode) => MODE_ALIASES[mode] ?? mode;

export const isKnownEditorMode = (mode) => Boolean(EDITOR_LANGUAGE_LOADERS[resolveEditorMode(mode)]);

export async function loadEditorLanguage(mode) {
  const load = EDITOR_LANGUAGE_LOADERS[resolveEditorMode(mode)];
  return load ? load() : null;
}
