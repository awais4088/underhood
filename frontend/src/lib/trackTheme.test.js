import { describe, expect, it } from 'vitest';
import { trackThemeStyle } from './trackTheme';

describe('trackThemeStyle', () => {
  it('makes the track color the primary color of the whole UI', () => {
    const style = trackThemeStyle('#f7df1e', 'light');
    expect(style['--primary']).toBe('#f7df1e');
    expect(style['--ring']).toBe('#f7df1e');
    expect(style['--sidebar-primary']).toBe('#f7df1e');
    expect(style['--primary-foreground']).not.toBe('#ffffff'); // dark text on yellow
  });

  it('tints hover and muted surfaces with the track color, more strongly in dark mode', () => {
    const light = trackThemeStyle('#3572a5', 'light');
    const dark = trackThemeStyle('#3572a5', 'dark');
    expect(light['--accent']).toMatch(/^#[0-9a-f]{6}$/);
    expect(light['--accent']).not.toBe(dark['--accent']);
    expect(light['--muted']).not.toBe('#ffffff');
  });

  it('uses the track color, not red, for errors', () => {
    const style = trackThemeStyle('#ff9900', 'dark');
    expect(style['--destructive']).toBe(style['--track-ink']);
  });

  it('only sets --track for a color it cannot parse', () => {
    expect(trackThemeStyle('var(--x)', 'light')).toEqual({ '--track': 'var(--x)' });
  });
});
