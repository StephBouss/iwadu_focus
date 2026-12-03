import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COUNTRIES, countryName, defaultCountryIso, findCountry, foldText, searchCountries, sortedCountries } from './countries';

describe('liste des pays', () => {
  it('a des codes ISO uniques et des indicatifs numériques', () => {
    const isos = COUNTRIES.map((country) => country.iso);
    expect(new Set(isos).size).toBe(isos.length);
    for (const country of COUNTRIES) {
      expect(country.iso, country.iso).toMatch(/^[A-Z]{2}$/);
      expect(country.dial, country.iso).toMatch(/^[1-9][0-9]{0,2}$/);
    }
    expect(findCountry('GA')).toMatchObject({ dial: '241', keepLeadingZero: true });
    expect(findCountry('FR')).toMatchObject({ dial: '33' });
    expect(findCountry('ZZ')).toBeUndefined();
  });

  it('a un drapeau SVG local pour chaque pays, et la licence', () => {
    for (const country of COUNTRIES) {
      expect(existsSync(`public/flags/${country.iso.toLowerCase()}.svg`), country.iso).toBe(true);
    }
    expect(existsSync('public/flags/LICENSE.txt')).toBe(true);
  });

  it('nomme les pays en français', () => {
    expect(countryName('GA')).toBe('Gabon');
    expect(countryName('CI')).toBe("Côte d’Ivoire");
    expect(countryName('DE')).toBe('Allemagne');
  });

  it('trie la liste par nom français', () => {
    const names = sortedCountries().map((country) => country.name);
    expect(names[0]).toBe('Afghanistan');
    expect(names.indexOf('Égypte')).toBeLessThan(names.indexOf('Espagne'));
  });
});

describe('recherche de pays', () => {
  const list = sortedCountries();
  it('ignore accents et casse', () => {
    expect(foldText('Côte d’Ivoire')).toBe("cote d'ivoire");
    expect(searchCountries(list, "cote d'ivoire").map((country) => country.iso)).toEqual(['CI']);
    expect(searchCountries(list, 'COTE D’IVOIRE').map((country) => country.iso)).toEqual(['CI']);
    expect(searchCountries(list, 'egypte').map((country) => country.iso)).toEqual(['EG']);
    expect(searchCountries(list, 'sénégal').map((country) => country.iso)).toEqual(['SN']);
  });
  it("cherche aussi par indicatif, avec ou sans « + »", () => {
    expect(searchCountries(list, '+241').map((country) => country.iso)).toEqual(['GA']);
    expect(searchCountries(list, '241').map((country) => country.iso)).toEqual(['GA']);
    expect(searchCountries(list, '+33').map((country) => country.iso)).toEqual(['FR']);
  });
  it('rend toute la liste pour une recherche vide', () => {
    expect(searchCountries(list, '   ')).toHaveLength(list.length);
  });
});

describe('pays par défaut', () => {
  it("prend la région de la première langue de l'appareil", () => {
    expect(defaultCountryIso(['fr-GA', 'fr'])).toBe('GA');
    expect(defaultCountryIso(['en', 'fr-CM'])).toBe('CM');
    expect(defaultCountryIso(['pt-br'])).toBe('BR');
  });
  it('se replie sur la France', () => {
    expect(defaultCountryIso(['en'])).toBe('FR');
    expect(defaultCountryIso([])).toBe('FR');
    expect(defaultCountryIso(['n’importe quoi', 'es-419'])).toBe('FR');
  });
});
