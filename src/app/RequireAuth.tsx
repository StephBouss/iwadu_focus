import { Navigate, Outlet } from 'react-router';
import { AppBackground } from '../components/ui/AppBackground';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { CurrentUserContext } from '../features/auth/current-user';
import { useSessionCheck } from '../features/auth/use-session-check';

// Protège les onglets. /connexion et /inscription restent publiques (hors de cette route).
export function RequireAuth() {
  const { state, retry } = useSessionCheck();

  if (state.status === 'anonymous') return <Navigate to="/connexion" replace />;

  if (state.status === 'ready') {
    return (
      <CurrentUserContext.Provider value={state.me}>
        <Outlet />
      </CurrentUserContext.Provider>
    );
  }

  return (
    <>
      <AppBackground />
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-3 px-5" aria-busy={state.status === 'loading'}>
        {state.status === 'loading' ? (
          <>
            <span className="sr-only">Chargement…</span>
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-40" />
          </>
        ) : (
          <EmptyState title="Connexion impossible" message={state.message} action={<Button onClick={retry}>Réessayer</Button>} />
        )}
      </main>
    </>
  );
}
