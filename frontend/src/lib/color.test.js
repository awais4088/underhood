import { describe, expect, it } from 'vitest';
import {
  MIN_TEXT_CONTRAST,
  contrastRatio,
  parseColor,
  readableForeground,
  relativeLuminance,
  textColorWithContrast,
} from './color';
import { trackThemeStyle } from './trackTheme';

const WHITE = { r: 255, g: 255, b: 255 };
const BLACK = { r: 0, g: 0, b: 0 };
const DARK_CARD = { r: 23, g: 23, b: 23 };

describe('parseColor', () => {
  it('reads hex and rgb() colors', () => {
    expect(parseColor('#3572a5')).toEqual({ r: 53, g: 114, b: 165 });
    expect(parseColor('#FFF')).toEqual(WHITE);
    expect(parseColor('#000000cc')).toEqual(BLACK);
    expect(parseColor('rgb(10, 20, 30)')).toEqual({ r: 10, g: 20, b: 30 });
    expect(parseColor('rgba(10 20 30 / 50%)')).toEqual({ r: 10, g: 20, b: 30 });
  });

  it('returns null for colors it cannot read', () => {
    expect(parseColor('rebeccapurple')).toBeNull();
    expect(parseColor('#12')).toBeNull();
    expect(parseColor(undefined)).toBeNull();
  });
});

describe('contrast', () => {
  it('matches the WCAG reference values', () => {
    expect(relativeLuminance(WHITE)).toBeCloseTo(1);
    expect(relativeLuminance(BLACK)).toBeCloseTo(0);
    expect(contrastRatio(BLACK, WHITE)).toBeCloseTo(21);
    expect(contrastRatio(WHITE, WHITE)).toBeCloseTo(1);
  });

  it('picks dark text on light colors and white text on dark ones', () => {
    expect(readableForeground(parseColor('#c99a06'))).toBe('#0a0a0a');
    expect(readableForeground(parseColor('#ffeb3b'))).toBe('#0a0a0a');
    expect(readableForeground(parseColor('#3572a5'))).toBe('#ffffff');
    expect(readableForeground(BLACK)).toBe('#ffffff');
  });
});

describe('textColorWithContrast', () => {
  const colors = ['#c99a06', '#3572a5', '#ffeb3b', '#00ffff', '#111111', '#808080', '#ff0000'];

  it.each(colors)('makes %s readable on light and dark surfaces', (color) => {
    for (const surface of [WHITE, DARK_CARD]) {
      const text = parseColor(textColorWithContrast(parseColor(color), surface));
      expect(contrastRatio(text, surface)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    }
  });

  it('keeps a color that is already readable', () => {
    expect(textColorWithContrast(parseColor('#1a4f8a'), WHITE)).toBe('#1a4f8a');
  });
});

describe('trackThemeStyle', () => {
  it('sets the accent, its foreground and a readable text color', () => {
    const style = trackThemeStyle('#c99a06', 'light');
    expect(style['--track']).toBe('#c99a06');
    expect(style['--track-foreground']).toBe('#0a0a0a');
    expect(contrastRatio(parseColor(style['--track-ink']), WHITE)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it('only sets the accent for colors it cannot read', () => {
    expect(trackThemeStyle('oklch(0.6 0.1 200)', 'dark')).toEqual({ '--track': 'oklch(0.6 0.1 200)' });
  });
});
