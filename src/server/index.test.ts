import { describe, expect, it } from 'vitest';
import { MESSAGES } from '../lib/messages';
import { createRequestHandler } from './index';

describe('createRequestHandler', () => {
  it('répond 503 sans révéler les variables quand la configuration manque', async () => {
    const handler = createRequestHandler({ DATABASE_URL_APP: 'mysql://valeur-secrete' });
    const response = await handler(new Request('http://localhost/api/health'));
    expect(response.status).toBe(503);
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ error: MESSAGES.unavailable });
    expect(text).not.toContain('valeur-secrete');
  });
  it('sert /api/health avec une configuration valide, sans toucher à la base', async () => {
    const handler = createRequestHandler({
      DATABASE_URL_APP: 'postgresql://iwadu_app:pw@ep-test.neon.tech/neondb',
      NEON_AUTH_URL: 'https://ep-test.neonauth.example.com/neondb/auth',
      NEON_AUTH_COOKIE_SECRET: 'x'.repeat(40),
    });
    const response = await handler(new Request('http://localhost/api/health'));
    expect(response.status).toBe(200);
  });
});
