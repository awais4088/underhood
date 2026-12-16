import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ScoreBadge } from './ScoreBadge';

afterEach(cleanup);

describe('ScoreBadge', () => {
  it('shows the score with its label', () => {
    render(<ScoreBadge label="Quiz" score={84.6} />);
    expect(screen.getByText('Quiz').parentElement.textContent).toBe('Quiz85%');
  });

  it('colors a score below the pass mark as not passed', () => {
    render(<ScoreBadge score={85} goodScore={90} />);
    expect(screen.getByText('85%').className).toContain('text-track-ink');
  });

  it('keeps a decimal just under the pass mark', () => {
    render(<ScoreBadge score={89.96} goodScore={90} />);
    expect(screen.getByText('89.9%')).toBeTruthy();
  });

  it('renders nothing without a score unless asked to', () => {
    const { container } = render(<ScoreBadge label="Interview" score={null} />);
    expect(container.textContent).toBe('');
    render(<ScoreBadge label="Coding" score={null} showEmpty />);
    expect(screen.getByText('Coding').parentElement.textContent).toBe('Coding—');
  });
});
