import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from 'jose';
import { z } from 'zod';
import { ServiceUnavailableError } from './errors.js';

export type AuthUser = { id: string; email: string; name: string };
export type VerifyToken = (token: string) => Promise<AuthUser>;

export class InvalidTokenError extends Error {
  constructor() {
    super('Jeton invalide');
    this.name = 'InvalidTokenError';
  }
}

const ClaimsSchema = z.object({
  sub: z.string().min(1),
  email: z.email(),
  name: z.string().nullish(),
  // Better Auth copie l'utilisateur dans le JWT (emailVerified). Une adresse non vérifiée est refusée ;
  // l'absence du champ reste acceptée tant qu'un vrai jeton Neon n'a pas été examiné.
  emailVerified: z.unknown().refine((value) => value !== false).optional(),
  email_verified: z.unknown().refine((value) => value !== false).optional(),
});

// Jeton Neon Auth : EdDSA, valable 15 minutes, émetteur et audience égaux à l'origine de Neon Auth.
export function createTokenVerifier(
  neonAuthUrl: string,
  getKey: JWTVerifyGetKey = createRemoteJWKSet(new URL(`${neonAuthUrl}/.well-known/jwks.json`)),
): VerifyToken {
  const origin = new URL(neonAuthUrl).origin;
  return async (token) => {
    let payload: unknown;
    try {
      ({ payload } = await jwtVerify(token, getKey, { algorithms: ['EdDSA'], issuer: origin, audience: origin }));
    } catch (error) {
      if (error instanceof errors.JWKSTimeout || !(error instanceof errors.JOSEError)) {
        throw new ServiceUnavailableError({ cause: error });
      }
      throw new InvalidTokenError();
    }
    const claims = ClaimsSchema.safeParse(payload);
    if (!claims.success) throw new InvalidTokenError();
    return { id: claims.data.sub, email: claims.data.email.toLowerCase(), name: claims.data.name ?? '' };
  };
}

export function readBearerToken(header: string | undefined): string | null {
  const match = header?.match(/^Bearer\s+(\S+)$/i);
  return match?.[1] ?? null;
}
