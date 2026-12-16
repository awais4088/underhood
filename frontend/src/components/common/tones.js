// Semantic tones shared by badges and colored text: neutral, info, success, warning, danger.
// Info uses the track accent (text-track-ink is the contrast-safe variant for text).

export const TONE_BADGE_CLASSES = {
  neutral: 'text-muted-foreground',
  info: 'border-track/40 bg-track/10 text-track-ink',
  success: 'border-success/40 bg-success/10 text-success',
  warning: 'border-warning/40 bg-warning/10 text-warning',
  danger: 'border-destructive/40 bg-destructive/10 text-destructive',
};

export const TONE_TEXT_CLASSES = {
  neutral: 'text-muted-foreground',
  info: 'text-track-ink',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-destructive',
};
