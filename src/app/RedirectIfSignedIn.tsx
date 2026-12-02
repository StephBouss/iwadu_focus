import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { AppBackground } from '../components/ui/AppBackground';
import { Skeleton } from '../components/ui/Skeleton';
import { useSessionCheck } from '../features/auth/use-session-check';

// Une personne déjà connectée n'a pas besoin du formulaire : direction « Ma journée ».
// Si la vérification échoue, le formulaire s'affiche normalement.
export function RedirectIfSignedIn({ children }: { children: ReactNode }) {
  const { state } = useSessionCheck();

  if (state.status === 'ready') return <Navigate to="/" replace />;
  if (state.status !== 'loading') return <>{children}</>;

  return (
    <>
      <AppBackground />
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-3 px-5" aria-busy="true">
        <span className="sr-only">Chargement…</span>
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-40" />
      </main>
    </>
  );
}
