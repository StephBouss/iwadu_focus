import { handleAuthProxyRequest } from '@neon/auth/server';
import type { ServerEnv } from './env.js';

export type AuthProxy = (request: Request) => Promise<Response>;

// Relais officiel de Neon : les cookies de session appartiennent à l'adresse de l'app (Safari).
export function createAuthProxy(env: Pick<ServerEnv, 'NEON_AUTH_URL' | 'NEON_AUTH_COOKIE_SECRET'>): AuthProxy {
  return (request) =>
    handleAuthProxyRequest({
      request,
      path: new URL(request.url).pathname.replace(/^\/api\/auth\//, ''),
      baseUrl: env.NEON_AUTH_URL,
      cookieSecret: env.NEON_AUTH_COOKIE_SECRET,
    });
}
