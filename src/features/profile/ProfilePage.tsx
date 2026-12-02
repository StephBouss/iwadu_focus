import { Button } from '../../components/ui/Button';
import { GlassCard } from '../../components/ui/GlassCard';
import { Panel } from '../../components/ui/Panel';
import { useCurrentUser } from '../auth/current-user';
import { useSignOut } from '../auth/use-sign-out';

export function ProfilePage() {
  const { user } = useCurrentUser();
  const { signOut, pending, error } = useSignOut();

  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Profil</h1>
      <Panel>
        <GlassCard className="flex flex-col gap-4">
          <div className="min-w-0">
            <p className="font-semibold">{user.name || 'Prénom non renseigné'}</p>
            <p className="break-words text-fg-muted">{user.email}</p>
          </div>
          <p className="text-fg-muted">Tes 3 questions métier arriveront à l'étape 1C.</p>
          {error && (
            <p role="alert" className="rounded-2xl bg-danger px-4 py-3 text-white">
              {error}
            </p>
          )}
          <Button variant="secondary" onClick={signOut} disabled={pending}>
            {pending ? 'Déconnexion…' : 'Se déconnecter'}
          </Button>
        </GlassCard>
      </Panel>
    </>
  );
}
