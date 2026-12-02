import { describe, expect, it } from 'vitest';
import { EnvError, readServerEnv } from './env';

const VALID = {
  DATABASE_URL_APP: 'postgresql://iwadu_app:pw@ep-test.neon.tech/neondb?sslmode=require',
  NEON_AUTH_URL: 'https://ep-test.neonauth.eu-central-1.aws.neon.tech/neondb/auth/',
  NEON_AUTH_COOKIE_SECRET: 'x'.repeat(40),
};

describe('readServerEnv', () => {
  it('accepte des variables valides et retire la barre finale de NEON_AUTH_URL', () => {
    expect(readServerEnv(VALID).NEON_AUTH_URL).toBe('https://ep-test.neonauth.eu-central-1.aws.neon.tech/neondb/auth');
  });
  it('nomme les variables manquantes', () => {
    expect(() => readServerEnv({})).toThrow(EnvError);
    expect(() => readServerEnv({})).toThrow('DATABASE_URL_APP, NEON_AUTH_URL, NEON_AUTH_COOKIE_SECRET');
  });
  it("n'affiche jamais une valeur invalide", () => {
    try {
      readServerEnv({ ...VALID, DATABASE_URL_APP: 'mysql://valeur-secrete', NEON_AUTH_COOKIE_SECRET: 'court-secret' });
      expect.unreachable();
    } catch (error) {
      const message = (error as Error).message;
      expect(message).toContain('DATABASE_URL_APP');
      expect(message).toContain('NEON_AUTH_COOKIE_SECRET');
      expect(message).not.toContain('valeur-secrete');
      expect(message).not.toContain('court-secret');
    }
  });
});
