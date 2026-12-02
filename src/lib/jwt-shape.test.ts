import { describe, expect, it } from 'vitest';
import { asJwt } from './jwt-shape';

describe('asJwt', () => {
  it('garde un jeton en trois parties base64url', () => {
    expect(asJwt('eyJhbGciOiJFZERTQSJ9.eyJzdWIiOiJ1In0.c2lnbl8tYQ')).toBe('eyJhbGciOiJFZERTQSJ9.eyJzdWIiOiJ1In0.c2lnbl8tYQ');
  });
  it('refuse le jeton de session opaque et les valeurs vides', () => {
    for (const value of ['Xk3n9QpLz7RwYb2T', 'a.b', 'a..c', 'a.b.c.d', 'a.b.c=', '', null, undefined, 42]) {
      expect(asJwt(value)).toBeNull();
    }
  });
});
