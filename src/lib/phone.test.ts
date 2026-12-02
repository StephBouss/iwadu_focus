import { describe, expect, it } from 'vitest';
import { formatPhone, normalizePhone } from './phone';

describe('normalizePhone', () => {
  it('donne le format E.164 pour des pays variés', () => {
    expect(normalizePhone('GA', '06 12 34 56')).toEqual({ ok: true, e164: '+24106123456' });
    expect(normalizePhone('FR', '06 12 34 56 78')).toEqual({ ok: true, e164: '+33612345678' });
    expect(normalizePhone('CI', '07 08 09 10 11')).toEqual({ ok: true, e164: '+2250708091011' });
    expect(normalizePhone('US', '(415) 555-0132')).toEqual({ ok: true, e164: '+14155550132' });
    expect(normalizePhone('CM', '6 71 23 45 67')).toEqual({ ok: true, e164: '+237671234567' });
  });

  it('retire un seul 0 de tête, sauf là où il fait partie du numéro', () => {
    expect(normalizePhone('FR', '0612345678')).toEqual({ ok: true, e164: '+33612345678' });
    expect(normalizePhone('FR', '612345678')).toEqual({ ok: true, e164: '+33612345678' });
    expect(normalizePhone('GA', '06123456')).toEqual({ ok: true, e164: '+24106123456' });
    expect(normalizePhone('IT', '06 1234 5678')).toEqual({ ok: true, e164: '+390612345678' });
  });

  it('accepte espaces, points, tirets et parenthèses', () => {
    expect(normalizePhone('FR', ' 06.12-34 (56) 78 ')).toEqual({ ok: true, e164: '+33612345678' });
  });

  it('vérifie les longueurs limites', () => {
    expect(normalizePhone('FR', '1234')).toEqual({ ok: true, e164: '+331234' });
    expect(normalizePhone('FR', '123')).toEqual({ ok: false, reason: 'invalid' });
    // 14 chiffres pour un indicatif à 1 chiffre : 15 au total, la limite E.164.
    expect(normalizePhone('US', '12345678901234')).toEqual({ ok: true, e164: '+112345678901234' });
    expect(normalizePhone('US', '123456789012345')).toEqual({ ok: false, reason: 'invalid' });
    // 13 chiffres + indicatif à 3 chiffres = 16 : trop long.
    expect(normalizePhone('GA', '1234567890123')).toEqual({ ok: false, reason: 'invalid' });
    expect(normalizePhone('GA', '123456789012')).toEqual({ ok: true, e164: '+241123456789012' });
  });

  it('distingue un numéro absent d’un numéro invalide', () => {
    expect(normalizePhone('FR', '')).toEqual({ ok: false, reason: 'missing' });
    expect(normalizePhone('FR', '  - . ')).toEqual({ ok: false, reason: 'missing' });
    expect(normalizePhone('FR', '06 12 AB')).toEqual({ ok: false, reason: 'invalid' });
    expect(normalizePhone('FR', '+33612345678')).toEqual({ ok: false, reason: 'invalid' });
    expect(normalizePhone('ZZ', '612345678')).toEqual({ ok: false, reason: 'invalid' });
  });
});

describe('formatPhone', () => {
  it("écrit l'indicatif puis le numéro par paires", () => {
    expect(formatPhone('+24106123456')).toBe('+241 06 12 34 56');
    expect(formatPhone('+33612345678')).toBe('+33 6 12 34 56 78');
    expect(formatPhone('+14155550132')).toBe('+1 41 55 55 01 32');
  });
  it('rend tel quel un texte inattendu', () => {
    expect(formatPhone('0612')).toBe('0612');
  });
});
