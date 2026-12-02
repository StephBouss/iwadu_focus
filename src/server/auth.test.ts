import { createLocalJWKSet, exportJWK, SignJWT, type JWTVerifyGetKey } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import { createTokenVerifier, InvalidTokenError, readBearerToken, type VerifyToken } from './auth';

const AUTH_URL = 'https://ep-test.neonauth.example.com/neondb/auth';
const ORIGIN = 'https://ep-test.neonauth.example.com';

async function newKeyPair() {
  return (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair;
}

let keys: CryptoKeyPair;
let otherKeys: CryptoKeyPair;
let verify: VerifyToken;

type SignOptions = { key?: CryptoKey; issuer?: string; audience?: string; expiresAt?: number | string; claims?: Record<string, unknown> };

function sign(options: SignOptions = {}) {
  return new SignJWT({ email: 'Awa@Example.com', name: 'Awa', ...options.claims })
    .setProtectedHeader({ alg: 'EdDSA', kid: 'test' })
    .setSubject('user-1')
    .setIssuer(options.issuer ?? ORIGIN)
    .setAudience(options.audience ?? ORIGIN)
    .setIssuedAt()
    .setExpirationTime(options.expiresAt ?? '15m')
    .sign(options.key ?? keys.privateKey);
}

beforeAll(async () => {
  keys = await newKeyPair();
  otherKeys = await newKeyPair();
  const jwk = { ...(await exportJWK(keys.publicKey)), kid: 'test', alg: 'EdDSA' };
  const getKey: JWTVerifyGetKey = createLocalJWKSet({ keys: [jwk] });
  verify = createTokenVerifier(AUTH_URL, getKey);
});

describe('createTokenVerifier', () => {
  it('accepte un jeton valide et renvoie l’utilisateur', async () => {
    await expect(verify(await sign())).resolves.toEqual({ id: 'user-1', email: 'awa@example.com', name: 'Awa' });
  });
  it('accepte un jeton sans prénom', async () => {
    await expect(verify(await sign({ claims: { name: null } }))).resolves.toMatchObject({ name: '' });
  });
  it('refuse un jeton expiré', async () => {
    await expect(verify(await sign({ expiresAt: Math.floor(Date.now() / 1000) - 60 }))).rejects.toBeInstanceOf(InvalidTokenError);
  });
  it('refuse une mauvaise signature', async () => {
    await expect(verify(await sign({ key: otherKeys.privateKey }))).rejects.toBeInstanceOf(InvalidTokenError);
  });
  it('refuse un mauvais émetteur ou une mauvaise audience', async () => {
    await expect(verify(await sign({ issuer: 'https://autre.example.com' }))).rejects.toBeInstanceOf(InvalidTokenError);
    await expect(verify(await sign({ audience: 'https://autre.example.com' }))).rejects.toBeInstanceOf(InvalidTokenError);
  });
  it('refuse un jeton sans e-mail', async () => {
    await expect(verify(await sign({ claims: { email: undefined } }))).rejects.toBeInstanceOf(InvalidTokenError);
  });
  it('refuse une adresse explicitement non vérifiée', async () => {
    await expect(verify(await sign({ claims: { emailVerified: false } }))).rejects.toBeInstanceOf(InvalidTokenError);
    await expect(verify(await sign({ claims: { email_verified: false } }))).rejects.toBeInstanceOf(InvalidTokenError);
  });
  it('accepte une adresse vérifiée, ou un jeton sans ce champ', async () => {
    await expect(verify(await sign({ claims: { emailVerified: true } }))).resolves.toMatchObject({ id: 'user-1' });
    await expect(verify(await sign({ claims: { email_verified: true } }))).resolves.toMatchObject({ id: 'user-1' });
    await expect(verify(await sign())).resolves.toMatchObject({ id: 'user-1' });
  });
  it('refuse un texte qui n’est pas un jeton', async () => {
    await expect(verify('pas-un-jeton')).rejects.toBeInstanceOf(InvalidTokenError);
  });
});

describe('readBearerToken', () => {
  it('lit le jeton de l’en-tête Authorization', () => {
    expect(readBearerToken('Bearer abc.def.ghi')).toBe('abc.def.ghi');
    expect(readBearerToken('bearer abc')).toBe('abc');
  });
  it('renvoie null sans en-tête valide', () => {
    expect(readBearerToken(undefined)).toBeNull();
    expect(readBearerToken('')).toBeNull();
    expect(readBearerToken('Basic abc')).toBeNull();
    expect(readBearerToken('Bearer ')).toBeNull();
  });
});
