import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../hooks';
import { SignupForm } from './SignupForm';

// Radix measures the checkbox; jsdom has no ResizeObserver.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

function renderForm() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthContext.Provider value={{ startSession: vi.fn() }}>
        <MemoryRouter>
          <SignupForm />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

describe('SignupForm', () => {
  it('keeps "Create account" disabled until the terms are accepted', () => {
    renderForm();
    const button = screen.getByRole('button', { name: 'Create account' });
    expect(button.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox'));
    expect(button.disabled).toBe(false);
    fireEvent.click(screen.getByRole('checkbox'));
    expect(button.disabled).toBe(true);
  });

  it('shows field problems after a submit attempt', () => {
    renderForm();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByText('Enter your name.')).toBeTruthy();
    expect(screen.getByText('Use at least 8 characters.')).toBeTruthy();
  });

  it('marks the fields to fix as invalid and shakes them on a failed submit', () => {
    const animate = vi.fn();
    HTMLElement.prototype.animate = animate;
    renderForm();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByLabelText('Name').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe('true');
    const shakesAfterFirstTry = animate.mock.calls.length;
    expect(shakesAfterFirstTry).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(animate.mock.calls.length).toBeGreaterThan(shakesAfterFirstTry);
    delete HTMLElement.prototype.animate;
  });
});
