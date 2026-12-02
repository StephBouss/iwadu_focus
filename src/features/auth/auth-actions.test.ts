import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api';
import { MESSAGES } from '../../lib/messages';

const getSession = vi.fn();
vi.mock('../../lib/auth-client', () => ({ authClient: { getSession: (...args: unknown[]) => getSession(...args) } }));

const { getAccessToken, savePendingSignup } = await import('./auth-actions');

const JWT = 'eyJhbGciOiJFZERTQSJ9.eyJzdWIiOiJ1In0.c2lnbg';
const session = (token: string) => ({ data: { session: { token }, user: { id: 'u' } }, error: null });

beforeEach(() => getSession.mockReset());

describe('getAccessToken', () => {
  it('demande au relais de contourner son cache et renvoie le JWT', async () => {
    getSession.mockResolvedValueOnce(session(JWT));
    await expect(getAccessToken()).resolves.toBe(JWT);
    expect(getSession).toHaveBeenCalledWith({ query: { disableCookieCache: true } });
  });
  it('renvoie null sans session', async () => {
    getSession.mockResolvedValueOnce({ data: null, error: null });
    await expect(getAccessToken()).resolves.toBeNull();
  });
  it("redemande une fois si la réponse en cache n'a que le jeton opaque", async () => {
    getSession.mockResolvedValueOnce(session('jeton-opaque')).mockResolvedValueOnce(session(JWT));
    await expect(getAccessToken()).resolves.toBe(JWT);
    expect(getSession).toHaveBeenLastCalledWith({
      query: { disableCookieCache: true },
      fetchOptions: { headers: { 'X-Force-Fetch': 'true' } },
    });
  });
  it("n'envoie jamais le jeton opaque : erreur visible à la place", async () => {
    getSession.mockResolvedValue(session('jeton-opaque'));
    const error = await getAccessToken().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ message: MESSAGES.unavailable, status: 503 });
    expect(getSession).toHaveBeenCalledTimes(2);
  });
});

describe('savePendingSignup', () => {
  const INPUT = { firstName: 'Awa', lastName: 'Ndong', email: 'awa@gmail.com', country: 'GA', phone: '06123456', sector: 'sante' };

  it("envoie le formulaire à l'API avant le lien magique", async () => {
    const fetchMock = vi.fn(async () => Response.json({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(savePendingSignup(INPUT)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith('/api/signup/pending', expect.objectContaining({ method: 'POST', body: JSON.stringify(INPUT) }));
    vi.unstubAllGlobals();
  });

  it('remonte le refus « compte existant » avec son statut', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: MESSAGES.accountExists }, { status: 409 })));
    await expect(savePendingSignup(INPUT)).rejects.toMatchObject({ message: MESSAGES.accountExists, status: 409 });
    vi.unstubAllGlobals();
  });
});
