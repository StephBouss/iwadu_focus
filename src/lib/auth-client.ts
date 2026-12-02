import { createAuthClient } from '@neon/auth';

// Le navigateur passe par /api/auth (relais sur l'adresse de l'app), jamais directement par Neon.
export const authClient = createAuthClient(`${window.location.origin}/api/auth`);
