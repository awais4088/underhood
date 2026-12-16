import { cleanup, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AUTH_STATUS } from '../constants';
import { AuthContext } from '../hooks';
import { PublicOnly } from './PublicOnly';
import { RequireAuth } from './RequireAuth';
import { RequireOnboarded } from './RequireOnboarded';

function CurrentPath() {
  const { pathname, search } = useLocation();
  return <p data-testid="path">{`${pathname}${search}`}</p>;
}

// Renders the guarded route tree at `path` with the given session and returns where it ended up.
function renderAt(path, auth) {
  cleanup();
  const router = createMemoryRouter(
    [
      { element: <PublicOnly />, children: [{ path: 'login', element: <CurrentPath /> }] },
      {
        element: <RequireAuth />,
        children: [
          { path: 'onboarding', element: <CurrentPath /> },
          { element: <RequireOnboarded />, children: [{ path: '*', element: <CurrentPath /> }] },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  render(
    <AuthContext.Provider value={{ redirectTo: null, ...auth }}>
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  );
  return screen.getByTestId('path').textContent;
}

const signedIn = (user) => ({ status: AUTH_STATUS.SIGNED_IN, user: { id: 1, onboarded: true, ...user } });
const signedOut = { status: AUTH_STATUS.SIGNED_OUT, user: null };

describe('route guards', () => {
  it('sends signed-out visitors to sign in, remembering the page', () => {
    expect(renderAt('/python/topics/gil?tab=quiz', signedOut)).toBe(
      '/login?next=%2Fpython%2Ftopics%2Fgil%3Ftab%3Dquiz',
    );
  });

  it('lets onboarded learners in', () => {
    expect(renderAt('/python/progress', signedIn())).toBe('/python/progress');
  });

  it('sends learners without a profile to onboarding, keeping the page unless it is Home', () => {
    expect(renderAt('/python/progress', signedIn({ onboarded: false }))).toBe(
      '/onboarding?next=%2Fpython%2Fprogress',
    );
    expect(renderAt('/home', signedIn({ onboarded: false }))).toBe('/onboarding');
    expect(renderAt('/onboarding', signedIn({ onboarded: false }))).toBe('/onboarding');
  });

  it('moves signed-in users off the sign-in page to Home or the new session’s target', () => {
    expect(renderAt('/login', signedIn())).toBe('/home');
    expect(renderAt('/login', { ...signedIn(), redirectTo: '/python' })).toBe('/python');
    expect(renderAt('/login', signedOut)).toBe('/login');
  });
});
