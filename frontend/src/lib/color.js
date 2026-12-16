// Color math for readable text on data-driven colors (WCAG 2 relative luminance and contrast ratio).
// Colors are { r, g, b } with 0-255 channels; parseColor reads hex and rgb()/rgba() strings.

// WCAG AA minimum contrast for normal-size text.
export const MIN_TEXT_CONTRAST = 4.5;

const BLACK = { r: 0, g: 0, b: 0 };
const WHITE = { r: 255, g: 255, b: 255 };
const NEAR_BLACK = '#0a0a0a';
const MIX_STEP = 0.02;

const HEX_PATTERN = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB_PATTERN = /^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)\s*(?:[,/].*)?\)$/i;

// Returns { r, g, b } for "#rgb", "#rgba", "#rrggbb", "#rrggbbaa", "rgb(...)" or "rgba(...)"; null otherwise.
// Alpha is ignored.
export function parseColor(color) {
  const value = String(color ?? '').trim();
  const hex = value.match(HEX_PATTERN)?.[1];
  if (hex) {
    const digits = hex.length <= 4 ? [...hex].map((digit) => digit + digit) : hex.match(/../g);
    const [r, g, b] = digits.map((pair) => parseInt(pair, 16));
    return { r, g, b };
  }
  const rgb = value.match(RGB_PATTERN);
  if (rgb) {
    const [r, g, b] = rgb.slice(1, 4).map((channel) => Math.min(255, Number(channel)));
    return { r, g, b };
  }
  return null;
}

export function toHex({ r, g, b }) {
  return `#${[r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;
}

// WCAG relative luminance, from 0 (black) to 1 (white).
export function relativeLuminance({ r, g, b }) {
  const [red, green, blue] = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

// WCAG contrast ratio between two colors, from 1 (same) to 21 (black on white).
export function contrastRatio(first, second) {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

// Blends `color` toward `target`; weight 0 keeps `color`, 1 gives `target`.
export function mixColors(color, target, weight) {
  const blend = (from, to) => from + (to - from) * weight;
  return { r: blend(color.r, target.r), g: blend(color.g, target.g), b: blend(color.b, target.b) };
}

// Near-black or white, whichever reads better on `background` (e.g. text on a filled button).
export function readableForeground(background) {
  return contrastRatio(background, BLACK) >= contrastRatio(background, WHITE) ? NEAR_BLACK : '#ffffff';
}

// `color` darkened (on light backgrounds) or lightened (on dark ones) just enough to reach `minContrast`
// against `background`, so colored text stays readable whatever the color is. Returns a hex string.
export function textColorWithContrast(color, background, minContrast = MIN_TEXT_CONTRAST) {
  const target = relativeLuminance(background) > 0.5 ? BLACK : WHITE;
  for (let weight = 0; weight < 1; weight += MIX_STEP) {
    const candidate = mixColors(color, target, weight);
    if (contrastRatio(candidate, background) >= minContrast) return toHex(candidate);
  }
  return toHex(target);
}
