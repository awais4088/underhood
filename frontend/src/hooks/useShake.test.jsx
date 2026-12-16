import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useShake } from './useShake';

function Shaker({ signal }) {
  const ref = useShake(signal);
  return <div ref={ref} />;
}

describe('useShake', () => {
  let animate;
  beforeEach(() => {
    animate = vi.fn();
    HTMLElement.prototype.animate = animate;
  });
  afterEach(() => {
    cleanup();
    delete HTMLElement.prototype.animate;
  });

  it('shakes each time the signal grows', () => {
    const { rerender } = render(<Shaker signal={0} />);
    expect(animate).not.toHaveBeenCalled();
    rerender(<Shaker signal={1} />);
    rerender(<Shaker signal={2} />);
    expect(animate).toHaveBeenCalledTimes(2);
  });

  it('does not shake again when an old signal comes back', () => {
    const { rerender } = render(<Shaker signal={1} />);
    rerender(<Shaker signal={0} />);
    rerender(<Shaker signal={1} />);
    expect(animate).toHaveBeenCalledTimes(1);
  });

  it('respects reduced motion', () => {
    window.matchMedia = vi.fn(() => ({ matches: true }));
    render(<Shaker signal={1} />);
    expect(animate).not.toHaveBeenCalled();
    delete window.matchMedia;
  });
});
