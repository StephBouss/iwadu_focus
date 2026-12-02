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
    savePendingSignup: vi.fn(async () => undefined),
    signupLimiter: vi.fn(() => true),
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
  it("préfère l'adresse posée par l'hébergeur à X-Forwarded-For", async () => {
    const cases: [Record<string, string>, string][] = [
      [{ 'cf-connecting-ip': '41.158.9.9', 'x-real-ip': '10.0.0.2', 'x-forwarded-for': '6.6.6.6, 41.158.9.9' }, '41.158.9.9'],
      [{ 'x-real-ip': '41.158.3.3', 'x-forwarded-for': '6.6.6.6' }, '41.158.3.3'],
      [{ 'x-forwarded-for': ' 41.158.1.2 , 10.0.0.1' }, '41.158.1.2'],
      [{}, 'inconnue'],
    ];
    for (const [headers, expected] of cases) {
      const accountLimiter = vi.fn(() => true);
      await setup({ accountLimiter }).app.request('/api/account/exists', postJson({ email: 'awa@gmail.com' }, headers));
      expect(accountLimiter).toHaveBeenCalledWith(expected);
    }
  });
});

describe('POST /api/signup/pending', () => {
  const SIGNUP = {
    firstName: ' Awa ',
    lastName: 'Ndong',
    email: ' Awa@Gmail.COM ',
    country: 'GA',
    phone: '06 12 34 56',
    sector: 'sante',
  };

  it('enregistre les informations nettoyées', async () => {
    const { app, deps } = setup({ accountExists: vi.fn(async () => false) });
    const response = await app.request('/api/signup/pending', postJson(SIGNUP));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ ok: true });
    expect(deps.accountExists).toHaveBeenCalledWith('awa@gmail.com');
    expect(deps.savePendingSignup).toHaveBeenCalledWith({
      email: 'awa@gmail.com',
      firstName: 'Awa',
      lastName: 'Ndong',
      phone: '+24106123456',
      sector: 'sante',
    });
  });

  it('refuse un champ invalide avec le message du formulaire', async () => {
    const { app, deps } = setup({ accountExists: vi.fn(async () => false) });
    const cases: [Record<string, unknown>, string][] = [
      [{ ...SIGNUP, firstName: '  ' }, MESSAGES.missingName],
      [{ ...SIGNUP, lastName: 'b'.repeat(61) }, MESSAGES.missingLastName],
      [{ ...SIGNUP, email: 'awa@' }, MESSAGES.signupInvalidEmail],
      [{ ...SIGNUP, phone: '' }, MESSAGES.missingPhone],
      [{ ...SIGNUP, phone: '12' }, MESSAGES.invalidPhone],
      [{ ...SIGNUP, sector: 'pirate' }, MESSAGES.missingSector],
    ];
    for (const [body, message] of cases) {
      const response = await app.request('/api/signup/pending', postJson(body));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: message });
    }
    expect(deps.savePendingSignup).not.toHaveBeenCalled();
  });

  it('refuse un corps illisible ou incomplet', async () => {
    const { app, deps } = setup();
    for (const body of ['pas du json', { email: 'awa@gmail.com' }, { ...SIGNUP, phone: 612345 }]) {
      const response = await app.request('/api/signup/pending', postJson(body));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: MESSAGES.unexpected });
    }
    expect(deps.accountExists).not.toHaveBeenCalled();
    expect(deps.savePendingSignup).not.toHaveBeenCalled();
  });

  it('refuse une adresse déjà inscrite', async () => {
    const { app, deps } = setup({ accountExists: vi.fn(async () => true) });
    const response = await app.request('/api/signup/pending', postJson(SIGNUP));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: MESSAGES.accountExists });
    expect(deps.savePendingSignup).not.toHaveBeenCalled();
  });

  it('limite les essais par adresse IP', async () => {
    const signupLimiter = vi.fn(() => false);
    const { app, deps } = setup({ signupLimiter });
    const response = await app.request('/api/signup/pending', postJson(SIGNUP, { 'cf-connecting-ip': '41.158.1.2' }));
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: MESSAGES.tooManyAttempts });
    expect(signupLimiter).toHaveBeenCalledWith('41.158.1.2');
    expect(deps.accountExists).not.toHaveBeenCalled();
    expect(deps.savePendingSignup).not.toHaveBeenCalled();
  });
});

describe('relais Neon Auth et adresses inconnues', () => {
  it('passe au relais les chemins du lien magique, de la session et de la déconnexion', async () => {
    const { app } = setup();
    for (const path of ['get-session', 'token', 'sign-in/magic-link', 'magic-link/verify', 'sign-out']) {
      const response = await app.request(`/api/auth/${path}?disableCookieCache=true`, { method: path.startsWith('sign') ? 'POST' : 'GET' });
      expect(await response.json()).toEqual({ proxied: `/api/auth/${path}` });
    }
  });
  it('bloque les autres chemins Neon Auth avec un 404 en français', async () => {
    const { app, deps } = setup();
    for (const path of ['sign-up/email', 'sign-in/email', 'sign-in/social', 'admin/list-users', 'get-session/', 'sign-up%2Femail', 'update-user']) {
      const response = await app.request(`/api/auth/${path}`, { method: 'POST' });
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: MESSAGES.notFound });
    }
    expect(deps.authProxy).not.toHaveBeenCalled();
  });
  it('répond 404 en français', async () => {
    const response = await setup().app.request('/api/inconnue');
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: MESSAGES.notFound });
  });
});
