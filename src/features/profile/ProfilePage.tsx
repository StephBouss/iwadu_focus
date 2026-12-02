import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../../components/ui/Button';
import { GlassCard } from '../../components/ui/GlassCard';
import { MESSAGES } from '../../lib/messages';
import { signOut } from '../auth/auth-actions';
import { useCurrentUser } from '../auth/current-user';

export function ProfilePage() {
  const { user } = useCurrentUser();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    setPending(true);
    setError(null);
    try {
      await signOut();
      navigate('/connexion', { replace: true });
    } catch {
      setError(MESSAGES.unexpected);
      setPending(false);
    }
  }

  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Profil</h1>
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
        <Button variant="secondary" onClick={handleSignOut} disabled={pending}>
          {pending ? 'Déconnexion…' : 'Se déconnecter'}
        </Button>
      </GlassCard>
    </>
  );
}
