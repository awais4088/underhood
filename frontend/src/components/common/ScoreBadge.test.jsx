import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ScoreBadge } from './ScoreBadge';

afterEach(cleanup);

describe('ScoreBadge', () => {
  it('shows the score with its label', () => {
    render(<ScoreBadge label="Assessment" score={84.6} />);
    expect(screen.getByText('Assessment').parentElement.textContent).toBe('Assessment85%');
  });

  it('colors a score below the pass mark as not passed', () => {
    render(<ScoreBadge score={85} goodScore={90} />);
    expect(screen.getByText('85%').className).toContain('text-warning');
  });
});
