import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiFetch } from '../../lib/api';
import { MeSchema, type Me } from '../../lib/api-schemas';
import { MESSAGES } from '../../lib/messages';
import { getAccessToken } from './auth-actions';

export type SessionState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'ready'; me: Me }
  | { status: 'error'; message: string };

// Lit la session Neon Auth (le kit finalise lui-même le retour du lien magique), puis /api/me.
export function useSessionCheck(): { state: SessionState; retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<SessionState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!active) return;
        if (!token) {
          setState({ status: 'anonymous' });
          return;
        }
        const me = await apiFetch('/api/me', MeSchema, { token });
        if (active) setState({ status: 'ready', me });
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          setState({ status: 'anonymous' });
          return;
        }
        const message = error instanceof ApiError ? error.message : navigator.onLine ? MESSAGES.unavailable : MESSAGES.offline;
        setState({ status: 'error', message });
      }
    })();
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  }, []);

  return { state, retry };
}
