import { describe, expect, it } from 'vitest';
import { normalizeEmail, normalizeName } from './email';

describe('normalizeEmail', () => {
  it('accepte une adresse Gmail', () => {
    expect(normalizeEmail('awa.ndong@gmail.com')).toBe('awa.ndong@gmail.com');
  });
  it("accepte une adresse d'entreprise et la nettoie", () => {
    expect(normalizeEmail('  Awa.Ndong@Iwadu-Groupe.GA ')).toBe('awa.ndong@iwadu-groupe.ga');
  });
  it('accepte une adresse avec un +', () => {
    expect(normalizeEmail('awa+focus@gmail.com')).toBe('awa+focus@gmail.com');
  });
  it('refuse les adresses mal écrites', () => {
    expect(normalizeEmail('')).toBeNull();
    expect(normalizeEmail('awa@')).toBeNull();
    expect(normalizeEmail('awa ndong@gmail.com')).toBeNull();
    expect(normalizeEmail('awa.gmail.com')).toBeNull();
  });
});

describe('normalizeName', () => {
  it('retire les espaces en trop', () => {
    expect(normalizeName('  Awa   Marie ')).toBe('Awa Marie');
  });
  it('refuse un prénom vide', () => {
    expect(normalizeName('   ')).toBeNull();
  });
  it('refuse un prénom de plus de 80 caractères', () => {
    expect(normalizeName('a'.repeat(81))).toBeNull();
    expect(normalizeName('a'.repeat(80))).toBe('a'.repeat(80));
  });
});
