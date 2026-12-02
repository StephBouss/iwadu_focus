import { describe, expect, it } from 'vitest';
import { createRateLimiter } from './rate-limit';

describe('createRateLimiter', () => {
  it('accepte 10 essais puis refuse le onzième dans la fenêtre', () => {
    let time = 0;
    const allow = createRateLimiter({ limit: 10, windowMs: 600_000, now: () => time });
    for (let i = 0; i < 10; i += 1) expect(allow('1.2.3.4')).toBe(true);
    expect(allow('1.2.3.4')).toBe(false);
    time = 599_999;
    expect(allow('1.2.3.4')).toBe(false);
  });
  it('accepte de nouveau après la fenêtre', () => {
    let time = 0;
    const allow = createRateLimiter({ limit: 2, windowMs: 1000, now: () => time });
    allow('a');
    allow('a');
    expect(allow('a')).toBe(false);
    time = 1000;
    expect(allow('a')).toBe(true);
  });
  it('compte chaque adresse séparément', () => {
    const allow = createRateLimiter({ limit: 1, windowMs: 1000, now: () => 0 });
    expect(allow('a')).toBe(true);
    expect(allow('b')).toBe(true);
    expect(allow('a')).toBe(false);
  });
  it('ne garde jamais plus de maxKeys adresses : retire les expirées, puis les plus anciennes', () => {
    let time = 0;
    const allow = createRateLimiter({ limit: 1, windowMs: 1000, now: () => time, maxKeys: 3 });
    allow('a');
    time = 500;
    allow('b');
    allow('c');
    time = 1200;
    // 'a' a expiré : il est retiré, 'b' et 'c' restent comptés.
    expect(allow('d')).toBe(true);
    expect(allow('b')).toBe(false);
    expect(allow('c')).toBe(false);
    // Table pleine sans adresse expirée : la moins récemment vue ('d') laisse sa place.
    expect(allow('e')).toBe(true);
    expect(allow('d')).toBe(true);
  });
  it('résiste à des milliers d’adresses inventées', () => {
    const allow = createRateLimiter({ limit: 10, windowMs: 600_000, now: () => 0, maxKeys: 100 });
    for (let i = 0; i < 10_000; i += 1) allow(`ip-${i}`);
    for (let i = 0; i < 10; i += 1) allow('vraie');
    expect(allow('vraie')).toBe(false);
  });
});
