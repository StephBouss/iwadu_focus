import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { z } from 'zod';
import { normalizeEmail } from '../lib/email.js';
import { MESSAGES } from '../lib/messages.js';
import { SignupRequestSchema, validateSignup } from '../lib/signup.js';
import { InvalidTokenError, readBearerToken, type AuthUser, type VerifyToken } from './auth.js';
import type { AuthProxy } from './auth-proxy.js';
import type { AccountExists, GetProfile, SavePendingSignup } from './db.js';
import { ServiceUnavailableError } from './errors.js';
import type { RateLimiter } from './rate-limit.js';

export type AppDeps = {
  verifyToken: VerifyToken;
  getProfile: GetProfile;
  accountExists: AccountExists;
  savePendingSignup: SavePendingSignup;
  authProxy: AuthProxy;
  accountLimiter: RateLimiter;
  signupLimiter: RateLimiter;
};

type AppEnv = { Variables: { user: AuthUser } };

const AccountCheckSchema = z.object({ email: z.string() });

// Adresse posée par l'hébergeur d'abord : Cloudflare ajoute l'IP à un X-Forwarded-For envoyé par le client,
// dont la première valeur peut donc être inventée. Vercel écrase X-Forwarded-For et pose x-real-ip.
function clientIp(header: (name: string) => string | undefined): string {
  return (
    header('cf-connecting-ip')?.trim() ||
    header('x-real-ip')?.trim() ||
    header('x-forwarded-for')?.split(',')[0]?.trim() ||
    'inconnue'
  );
}

// Seuls les chemins Neon Auth dont l'app a besoin passent le relais (lien magique, session, JWT, déconnexion).
// Les autres méthodes (mot de passe, OAuth, admin…) répondent 404, même si elles sont actives chez Neon.
const ALLOWED_AUTH_PATHS = new Set(['get-session', 'token', 'sign-in/magic-link', 'magic-link/verify', 'sign-out']);

function describeError(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : 'inconnue';
}

export function createApp(deps: AppDeps) {
  const app = new Hono<AppEnv>().basePath('/api');

  const requireUser = createMiddleware<AppEnv>(async (c, next) => {
    const token = readBearerToken(c.req.header('authorization'));
    if (!token) return c.json({ error: MESSAGES.sessionExpired }, 401);
    try {
      c.set('user', await deps.verifyToken(token));
    } catch (error) {
      if (error instanceof InvalidTokenError) return c.json({ error: MESSAGES.sessionExpired }, 401);
      throw error;
    }
    await next();
  });

  app.get('/health', (c) => c.json({ ok: true }));

  app.all('/auth/*', (c) => {
    // Même calcul que le relais (auth-proxy.ts) : le chemin contrôlé est celui envoyé à Neon Auth.
    const path = new URL(c.req.url).pathname.replace(/^\/api\/auth\//, '');
    if (!ALLOWED_AUTH_PATHS.has(path)) return c.json({ error: MESSAGES.notFound }, 404);
    return deps.authProxy(c.req.raw);
  });

  app.post('/account/exists', async (c) => {
    c.header('Cache-Control', 'no-store');
    if (!deps.accountLimiter(clientIp((name) => c.req.header(name)))) {
      return c.json({ error: MESSAGES.tooManyAttempts }, 429);
    }
    const body = AccountCheckSchema.safeParse(await c.req.json().catch(() => null));
    const email = body.success ? normalizeEmail(body.data.email) : null;
    if (!email) return c.json({ error: MESSAGES.invalidEmail }, 400);
    return c.json({ exists: await deps.accountExists(email) });
  });

  // Appelé par le formulaire « Créer un compte » juste avant l'envoi du lien magique.
  app.post('/signup/pending', async (c) => {
    c.header('Cache-Control', 'no-store');
    if (!deps.signupLimiter(clientIp((name) => c.req.header(name)))) {
      return c.json({ error: MESSAGES.tooManyAttempts }, 429);
    }
    const body = SignupRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: MESSAGES.unexpected }, 400);
    const signup = validateSignup(body.data);
    if (!signup.ok) return c.json({ error: Object.values(signup.errors)[0] ?? MESSAGES.unexpected }, 400);
    if (await deps.accountExists(signup.data.email)) return c.json({ error: MESSAGES.accountExists }, 409);
    await deps.savePendingSignup(signup.data);
    return c.json({ ok: true });
  });

  app.get('/me', requireUser, async (c) => {
    c.header('Cache-Control', 'no-store');
    const user = c.get('user');
    return c.json({ user, profile: await deps.getProfile(user) });
  });

  app.notFound((c) => c.json({ error: MESSAGES.notFound }, 404));

  app.onError((error, c) => {
    if (error instanceof ServiceUnavailableError) {
      console.error('[api] service indisponible :', describeError(error.cause));
      return c.json({ error: MESSAGES.unavailable }, 503);
    }
    console.error('[api] erreur imprévue :', describeError(error));
    return c.json({ error: MESSAGES.unexpected }, 500);
  });

  return app;
}
