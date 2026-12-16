// Every route in the app. Track routes live under /:languageId, so every language from the
// backend gets the same pages without code changes. Pages and layouts load lazily, so the public pages
// (landing, sign-in, legal) don't download the app. A page that fails to load or render shows
// RouteErrorPage (reload or go home) instead of a crash screen.
//
// Access (docs/AUTH.md): AuthProvider restores the session first. Public pages are open to everyone;
// sign-in and sign-up send signed-in users on (PublicOnly); app pages need an account (RequireAuth) and a
// learning profile (RequireOnboarded, else /onboarding first).
import { createBrowserRouter, Outlet } from 'react-router-dom';
import { NotFoundPage } from '@/components/layout/NotFoundPage';
import { RouteErrorPage } from '@/components/layout/RouteErrorPage';
import { AuthProvider } from '@/features/auth/components/AuthProvider';
import { PublicOnly } from '@/features/auth/components/PublicOnly';
import { RequireAuth } from '@/features/auth/components/RequireAuth';
import { RequireOnboarded } from '@/features/auth/components/RequireOnboarded';

// Turns a module's named export into the shape React Router's `lazy` expects.
const lazyPage = (loadModule, exportName) => async () => ({ Component: (await loadModule())[exportName] });

const loadAppLayout = lazyPage(() => import('@/components/layout/AppLayout'), 'AppLayout');

const trackRoutes = {
  // Track pages: app header, track sidebar (curriculum) and the mentor (TrackLayout).
  path: ':languageId',
  lazy: lazyPage(() => import('@/features/languages/components/TrackLayout'), 'TrackLayout'),
  children: [
    { index: true, lazy: lazyPage(() => import('@/features/languages/pages/TrackPage'), 'TrackPage') },
    {
      path: 'topics/:topicId',
      lazy: lazyPage(() => import('@/features/topics/pages/TopicPage'), 'TopicPage'),
    },
    {
      path: 'assessments/:assessmentId',
      lazy: lazyPage(() => import('@/features/assessments/pages/AssessmentPage'), 'AssessmentPage'),
    },
    {
      path: 'interviews',
      lazy: lazyPage(() => import('@/features/interviews/pages/InterviewCenterPage'), 'InterviewCenterPage'),
    },
    {
      path: 'progress',
      lazy: lazyPage(() => import('@/features/evaluation/pages/ProgressPage'), 'ProgressPage'),
    },
    {
      path: 'interviews/:interviewId',
      lazy: lazyPage(
        () => import('@/features/interviews/pages/InterviewSessionPage'),
        'InterviewSessionPage',
      ),
    },
  ],
};

export const router = createBrowserRouter([
  {
    element: (
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      {
        // Public pages.
        errorElement: <RouteErrorPage />,
        children: [
          {
            index: true,
            lazy: lazyPage(() => import('@/features/marketing/pages/LandingPage'), 'LandingPage'),
          },
          { path: 'terms', lazy: lazyPage(() => import('@/features/legal/pages/TermsPage'), 'TermsPage') },
          {
            path: 'privacy',
            lazy: lazyPage(() => import('@/features/legal/pages/PrivacyPage'), 'PrivacyPage'),
          },
          {
            element: <PublicOnly />,
            children: [
              { path: 'login', lazy: lazyPage(() => import('@/features/auth/pages/LoginPage'), 'LoginPage') },
              {
                path: 'signup',
                lazy: lazyPage(() => import('@/features/auth/pages/SignupPage'), 'SignupPage'),
              },
            ],
          },
        ],
      },
      {
        // Signed-in pages.
        element: <RequireAuth />,
        errorElement: <RouteErrorPage />,
        children: [
          {
            path: 'onboarding',
            lazy: lazyPage(() => import('@/features/profile/pages/OnboardingPage'), 'OnboardingPage'),
          },
          {
            element: <RequireOnboarded />,
            children: [
              {
                // Home and Settings: app header and a centered column.
                lazy: loadAppLayout,
                children: [
                  {
                    path: 'home',
                    handle: { fullBleed: true },
                    lazy: lazyPage(() => import('@/features/languages/pages/HomePage'), 'HomePage'),
                  },
                  {
                    path: 'settings',
                    lazy: lazyPage(() => import('@/features/settings/pages/SettingsPage'), 'SettingsPage'),
                  },
                ],
              },
              trackRoutes,
            ],
          },
        ],
      },
      {
        // Unknown pages deeper than a track page (one segment is a track id, handled by TrackLayout).
        lazy: loadAppLayout,
        children: [{ path: '*', element: <NotFoundPage /> }],
      },
    ],
  },
]);
