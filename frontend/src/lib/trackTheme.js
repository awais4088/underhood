import { mixColors, parseColor, readableForeground, textColorWithContrast, toHex } from './color';

// Surfaces that track-colored text sits on: the card colors of src/index.css ...
const SURFACES = { light: { r: 255, g: 255, b: 255 }, dark: { r: 23, g: 23, b: 23 } };
// ... tinted by the strongest track background used behind text (bg-track/15).
const STRONGEST_TINT = 0.15;
// How much of the track color goes into hover/selected surfaces and muted areas (tabs, chips).
const ACCENT_TINT = { light: 0.14, dark: 0.22 };
const MUTED_TINT = { light: 0.07, dark: 0.1 };

// CSS variables for a track's color, set on the element that wraps the track's UI. Inside a track
// the whole UI follows its color, so no track is hard-coded and nothing falls back to grey/red:
//   --track             the color itself: backgrounds, borders, progress bars (bg-track, border-track)
//   --track-foreground  near-black or white text on a --track background (text-track-foreground)
//   --track-ink         the color adjusted to a 4.5:1 contrast for text and icons in the current theme
//                       (text-track-ink)
//   --primary, --ring, --sidebar-primary   shadcn's primary buttons, selected chips/tabs, focus rings
//   --accent, --sidebar-accent             hover and selected surfaces, tinted with the track color
//   --muted, --secondary                   tab bars, chips and secondary buttons, lightly tinted
//   --destructive                          errors and warnings: the contrast-safe track color, never red
// Colors that can't be parsed only set --track; the other variables keep their defaults from index.css.
export function trackThemeStyle(color, theme) {
  const rgb = parseColor(color);
  if (!rgb) return { '--track': color };
  const mode = theme === 'dark' ? 'dark' : 'light';
  const surface = SURFACES[mode];
  const foreground = readableForeground(rgb);
  const accent = toHex(mixColors(surface, rgb, ACCENT_TINT[mode]));
  const muted = toHex(mixColors(surface, rgb, MUTED_TINT[mode]));
  const ink = textColorWithContrast(rgb, mixColors(surface, rgb, STRONGEST_TINT));
  return {
    '--track': color,
    '--track-foreground': foreground,
    '--track-ink': ink,
    '--primary': color,
    '--primary-foreground': foreground,
    '--ring': color,
    '--sidebar-primary': color,
    '--sidebar-primary-foreground': foreground,
    '--sidebar-ring': color,
    '--accent': accent,
    '--sidebar-accent': accent,
    '--muted': muted,
    '--secondary': muted,
    '--destructive': ink,
  };
}
