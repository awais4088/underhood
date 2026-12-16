import { mixColors, parseColor, readableForeground, textColorWithContrast } from './color';

// Surfaces that track-colored text sits on: the card colors of src/index.css ...
const SURFACES = { light: { r: 255, g: 255, b: 255 }, dark: { r: 23, g: 23, b: 23 } };
// ... tinted by the strongest track background used behind text (bg-track/15).
const STRONGEST_TINT = 0.15;

// CSS variables for a language's accent color, set on the element that wraps the track's UI:
//   --track             the color itself: backgrounds, borders, progress bars (bg-track, border-track)
//   --track-foreground  near-black or white text on a --track background (text-track-foreground)
//   --track-ink         the color adjusted to a 4.5:1 contrast for text and icons in the current theme
//                       (text-track-ink)
// Colors that can't be parsed only set --track; the other variables keep their defaults from index.css.
export function trackThemeStyle(color, theme) {
  const rgb = parseColor(color);
  if (!rgb) return { '--track': color };
  const surface = SURFACES[theme] ?? SURFACES.light;
  return {
    '--track': color,
    '--track-foreground': readableForeground(rgb),
    '--track-ink': textColorWithContrast(rgb, mixColors(surface, rgb, STRONGEST_TINT)),
  };
}
