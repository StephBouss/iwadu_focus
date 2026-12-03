import { MESSAGES } from '../lib/messages.js';
import { createApp } from './app.js';
import { createTokenVerifier } from './auth.js';
import { createAuthProxy } from './auth-proxy.js';
import { createDatabase } from './db.js';
import { readServerEnv, type ServerEnv } from './env.js';
import { createRateLimiter } from './rate-limit.js';

export type RequestHandler = (request: Request) => Promise<Response>;

function buildApp(env: ServerEnv) {
  const database = createDatabase(env.DATABASE_URL_APP);
  return createApp({
    verifyToken: createTokenVerifier(env.NEON_AUTH_URL),
    getProfile: database.getProfile,
    accountExists: database.accountExists,
    savePendingSignup: database.savePendingSignup,
    authProxy: createAuthProxy(env),
    accountLimiter: createRateLimiter({ limit: 10, windowMs: 10 * 60 * 1000 }),
    // Même réglage que /account/exists, compteur séparé.
    signupLimiter: createRateLimiter({ limit: 10, windowMs: 10 * 60 * 1000 }),
  });
}

// Point d'entrée commun à Vercel, au serveur Vite et (plus tard) à Cloudflare.
export function createRequestHandler(source: Record<string, string | undefined>): RequestHandler {
  let app: ReturnType<typeof buildApp> | undefined;
  return async (request) => {
    if (!app) {
      try {
        app = buildApp(readServerEnv(source));
      } catch (error) {
        console.error('[api]', error instanceof Error ? error.message : 'configuration invalide');
        return Response.json({ error: MESSAGES.unavailable }, { status: 503 });
      }
    }
    return app.fetch(request);
  };
}
