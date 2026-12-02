const JWT_SHAPE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

// Garde la valeur seulement si elle a la forme d'un JWT (trois parties base64url) ; sinon null.
export function asJwt(value: unknown): string | null {
  return typeof value === 'string' && JWT_SHAPE.test(value) ? value : null;
}
