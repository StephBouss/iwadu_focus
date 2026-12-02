import { describe, expect, it, vi } from 'vitest';
import { MESSAGES } from '../lib/messages';
import { createApp, type AppDeps } from './app';
import { InvalidTokenError, type AuthUser } from './auth';
import { ServiceUnavailableError } from './errors';

const USER: AuthUser = { id: 'user-1', email: 'awa@gmail.com', name: 'Awa' };

function setup(overrides: Partial<AppDeps> = {}) {
  const deps: AppDeps = {
    verifyToken: vi.fn(async (token: string) => {
      if (token === 'bon-jeton') return USER;
      throw new InvalidTokenError();
    }),
    getProfile: vi.fn(async () => null),
    accountExists: vi.fn(async () => true),
    authProxy: vi.fn(async (request: Request) => Response.json({ proxied: new URL(request.url).pathname })),
    accountLimiter: vi.fn(() => true),
    ...overrides,
  };
  return { app: createApp(deps), deps };
}

const postJson = (body: unknown, headers: Record<string, string> = {}) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});

describe('GET /api/health', () => {
  it('répond ok', async () => {
    const response = await setup().app.request('/api/health');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });
});

describe('GET /api/me', () => {
  it('refuse une requête sans jeton', async () => {
    const response = await setup().app.request('/api/me');
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: MESSAGES.sessionExpired });
  });
  it('refuse un jeton invalide', async () => {
    const response = await setup().app.request('/api/me', { headers: { authorization: 'Bearer mauvais' } });
    expect(response.status).toBe(401);
  });
  it("renvoie l'utilisateur et un profil vide", async () => {
    const { app, deps } = setup();
    const response = await app.request('/api/me', { headers: { authorization: 'Bearer bon-jeton' } });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ user: USER, profile: null });
    expect(deps.getProfile).toHaveBeenCalledWith(USER);
  });
  it('répond 503 sans détail si la base est injoignable', async () => {
    const getProfile = vi.fn(async () => {
      throw new ServiceUnavailableError({ cause: new Error('password=secret host=ep-test') });
    });
    const response = await setup({ getProfile }).app.request('/api/me', { headers: { authorization: 'Bearer bon-jeton' } });
    expect(response.status).toBe(503);
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ error: MESSAGES.unavailable });
    expect(text).not.toContain('secret');
  });
  it('répond 500 avec un message général pour une erreur imprévue', async () => {
    const getProfile = vi.fn(async () => {
      throw new Error('select * from profiles');
    });
    const response = await setup({ getProfile }).app.request('/api/me', { headers: { authorization: 'Bearer bon-jeton' } });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: MESSAGES.unexpected });
  });
});

describe('POST /api/account/exists', () => {
  it("nettoie l'adresse puis répond", async () => {
    const { app, deps } = setup();
    const response = await app.request('/api/account/exists', postJson({ email: '  Awa@Gmail.COM ' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ exists: true });
    expect(deps.accountExists).toHaveBeenCalledWith('awa@gmail.com');
  });
  it('répond faux pour une adresse sans compte', async () => {
    const { app } = setup({ accountExists: vi.fn(async () => false) });
    const response = await app.request('/api/account/exists', postJson({ email: 'nouveau@entreprise.ga' }));
    expect(await response.json()).toEqual({ exists: false });
  });
  it('refuse une adresse mal écrite ou un corps illisible', async () => {
    const { app, deps } = setup();
    for (const body of [{ email: 'awa@' }, { autre: 1 }, 'pas du json']) {
      const response = await app.request('/api/account/exists', postJson(body));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: MESSAGES.invalidEmail });
    }
    expect(deps.accountExists).not.toHaveBeenCalled();
  });
  it('limite les essais par adresse IP', async () => {
    const accountLimiter = vi.fn(() => false);
    const { app, deps } = setup({ accountLimiter });
    const response = await app.request('/api/account/exists', postJson({ email: 'awa@gmail.com' }, { 'x-forwarded-for': '41.158.1.2, 10.0.0.1' }));
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: MESSAGES.tooManyAttempts });
    expect(accountLimiter).toHaveBeenCalledWith('41.158.1.2');
    expect(deps.accountExists).not.toHaveBeenCalled();
  });
});

describe('relais Neon Auth et adresses inconnues', () => {
  it('passe /api/auth/* au relais', async () => {
    const response = await setup().app.request('/api/auth/get-session');
    expect(await response.json()).toEqual({ proxied: '/api/auth/get-session' });
  });
  it('répond 404 en français', async () => {
    const response = await setup().app.request('/api/inconnue');
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: MESSAGES.notFound });
  });
});
