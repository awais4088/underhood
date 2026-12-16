// Semantic tones shared by badges and colored text: neutral, info, success, caution, attention.
//
// Learning outcomes never use red: a score below the mark, a failed quiz, a wrong answer or a failing
// test is shown in the track's own color, told apart by icon and wording. Red (`destructive`) is only
// for real system errors (ErrorBanner, a failed request, an over-limit character count).
// - info: a neutral accent in the track color.
// - caution: close to the mark (a dashed track-colored outline).
// - attention: well below the mark or not passed (a filled track tint, stronger text).
// text-track-ink is the contrast-safe variant of the track color for text (lib/trackTheme.js).

export const TONE_BADGE_CLASSES = {
  neutral: 'text-muted-foreground',
  info: 'border-track/40 bg-track/10 text-track-ink',
  success: 'border-success/40 bg-success/10 text-success',
  caution: 'border-dashed border-track/70 text-track-ink',
  attention: 'border-track/60 bg-track/15 font-semibold text-track-ink',
};

export const TONE_TEXT_CLASSES = {
  neutral: 'text-muted-foreground',
  info: 'text-track-ink',
  success: 'text-success',
  caution: 'text-track-ink',
  attention: 'text-track-ink',
};

// Containers and icons for an outcome that needs attention (a wrong answer, a failing test).
export const ATTENTION_BOX_CLASSES = 'border-track/60 bg-track/10';
export const ATTENTION_ICON_CLASSES = 'text-track-ink';
