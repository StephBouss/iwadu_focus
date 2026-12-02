import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MESSAGES } from '../../lib/messages';
import { signOut } from './auth-actions';

// Déconnexion partagée (Profil et menu latéral) : appel, puis retour à /connexion.
export function useSignOut() {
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

  return { signOut: handleSignOut, pending, error };
}
