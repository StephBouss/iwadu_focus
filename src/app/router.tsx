import { createBrowserRouter, Outlet, type RouteObject } from 'react-router';
import { LoginPage } from '../features/auth/LoginPage';
import { SignupPage } from '../features/auth/SignupPage';
import { MatrixPage } from '../features/matrix/MatrixPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { TasksPage } from '../features/tasks/TasksPage';
import { TodayPage } from '../features/today/TodayPage';
import { AppShell } from './AppShell';
import { NotFoundPage } from './NotFoundPage';
import { RedirectIfSignedIn } from './RedirectIfSignedIn';
import { RequireAuth } from './RequireAuth';

// La page /design n'existe qu'en développement, sans connexion : en production, la branche est supprimée.
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/design',
        element: <AppShell />,
        hydrateFallbackElement: <div className="min-h-dvh" />,
        children: [{ index: true, lazy: async () => ({ Component: (await import('../features/design/DesignPage')).DesignPage }) }],
      },
    ]
  : [];

export const router = createBrowserRouter([
  {
    element: <RedirectIfSignedIn><Outlet /></RedirectIfSignedIn>,
    children: [
      { path: '/connexion', element: <LoginPage /> },
      { path: '/inscription', element: <SignupPage /> },
    ],
  },
  ...devRoutes,
  {
    element: <RequireAuth />,
    children: [
      {
        path: '/',
        element: <AppShell />,
        children: [
          { index: true, element: <TodayPage /> },
          { path: 'taches', element: <TasksPage /> },
          { path: 'matrice', element: <MatrixPage /> },
          { path: 'profil', element: <ProfilePage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
