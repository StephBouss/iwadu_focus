import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError, apiFetch } from './api';
import { MESSAGES } from './messages';

const Schema = z.object({ ok: z.boolean() });

function fakeFetch(status: number, body: unknown) {
  return vi.fn(async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));
}

describe('apiFetch', () => {
  it('renvoie la réponse validée', async () => {
    await expect(apiFetch('/api/health', Schema, {}, fakeFetch(200, { ok: true }))).resolves.toEqual({ ok: true });
  });
  it('ajoute le jeton et le corps JSON', async () => {
    const fetchImpl = fakeFetch(200, { ok: true });
    await apiFetch('/api/x', Schema, { method: 'POST', body: { email: 'a@b.ga' }, token: 'jeton' }, fetchImpl);
    expect(fetchImpl).toHaveBeenCalledWith('/api/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer jeton' },
      body: '{"email":"a@b.ga"}',
    });
  });
  it("reprend le message français de l'API", async () => {
    await expect(apiFetch('/api/x', Schema, {}, fakeFetch(429, { error: MESSAGES.tooManyAttempts }))).rejects.toEqual(
      new ApiError(MESSAGES.tooManyAttempts, 429),
    );
  });
  it('choisit un message selon le code si le corps est illisible', async () => {
    await expect(apiFetch('/api/x', Schema, {}, fakeFetch(401, 'x'))).rejects.toMatchObject({ message: MESSAGES.sessionExpired, status: 401 });
    await expect(apiFetch('/api/x', Schema, {}, fakeFetch(503, 'x'))).rejects.toMatchObject({ message: MESSAGES.unavailable, status: 503 });
    await expect(apiFetch('/api/x', Schema, {}, fakeFetch(400, 'x'))).rejects.toMatchObject({ message: MESSAGES.unexpected, status: 400 });
  });
  it('signale une coupure de réseau', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(apiFetch('/api/x', Schema, {}, fetchImpl)).rejects.toMatchObject({ message: MESSAGES.offline, status: 0 });
  });
  it('refuse une réponse de forme inattendue', async () => {
    await expect(apiFetch('/api/x', Schema, {}, fakeFetch(200, { ok: 'oui' }))).rejects.toMatchObject({ message: MESSAGES.unexpected });
  });
});
