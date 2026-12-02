import { createBrowserRouter, type RouteObject } from 'react-router';
import { MatrixPage } from '../features/matrix/MatrixPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { TasksPage } from '../features/tasks/TasksPage';
import { TodayPage } from '../features/today/TodayPage';
import { AppShell } from './AppShell';
import { NotFoundPage } from './NotFoundPage';

// La page /design n'existe qu'en développement : en production, la branche est supprimée et le fichier n'est pas inclus.
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: 'design',
        lazy: async () => ({ Component: (await import('../features/design/DesignPage')).DesignPage }),
      },
    ]
  : [];

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    hydrateFallbackElement: <div className="min-h-dvh" />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'taches', element: <TasksPage /> },
      { path: 'matrice', element: <MatrixPage /> },
      { path: 'profil', element: <ProfilePage /> },
      ...devRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
