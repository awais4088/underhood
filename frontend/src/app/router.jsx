// Every route in the app. Track routes live under /:languageId, so every language from the
// backend gets the same pages without code changes. Pages load lazily to keep the first load small.
// A page that fails to load or render shows RouteErrorPage (reload or go home) instead of a crash screen.
import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { NotFoundPage } from '@/components/layout/NotFoundPage';
import { RouteErrorPage } from '@/components/layout/RouteErrorPage';
import { TrackLayout } from '@/features/languages/components/TrackLayout';

// Turns a module's named page export into the shape React Router's `lazy` expects.
const lazyPage = (loadModule, exportName) => async () => ({ Component: (await loadModule())[exportName] });

export const router = createBrowserRouter([
  {
    // Home and unknown pages: app header and a centered column.
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        index: true,
        lazy: lazyPage(() => import('@/features/languages/pages/DashboardPage'), 'DashboardPage'),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    // Track pages: app header, track sidebar (curriculum) and the mentor (TrackLayout).
    path: ':languageId',
    element: <TrackLayout />,
    errorElement: <RouteErrorPage />,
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
        lazy: lazyPage(
          () => import('@/features/interviews/pages/InterviewCenterPage'),
          'InterviewCenterPage',
        ),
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
  },
]);
