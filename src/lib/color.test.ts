import { describe, expect, it } from 'vitest';
import { contrastRatio, relativeLuminance } from './color';

describe('contrastRatio', () => {
  it('donne 21 entre blanc et noir', () => {
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
  });
  it('donne 1 pour deux couleurs identiques', () => {
    expect(contrastRatio('#FFC21A', '#FFC21A')).toBeCloseTo(1, 5);
  });
  it("ne dépend pas de l'ordre", () => {
    expect(contrastRatio('#091C18', '#FFC21A')).toBeCloseTo(contrastRatio('#FFC21A', '#091C18'), 10);
  });
  it('confirme les ratios de CLAUDE.md', () => {
    const inkOnYellow = contrastRatio('#091C18', '#FFC21A');
    expect(inkOnYellow).toBeGreaterThan(10.5);
    expect(inkOnYellow).toBeLessThan(11.3);
    const whiteOnRed = contrastRatio('#FFFFFF', '#DC2626');
    expect(whiteOnRed).toBeGreaterThan(4.7);
    expect(whiteOnRed).toBeLessThan(4.9);
    const whiteOnGreen = contrastRatio('#FFFFFF', '#15803D');
    expect(whiteOnGreen).toBeGreaterThan(4.9);
    expect(whiteOnGreen).toBeLessThan(5.1);
    const darkYellowOnWhite = contrastRatio('#8A5A00', '#FFFFFF');
    expect(darkYellowOnWhite).toBeGreaterThan(5.5);
    expect(darkYellowOnWhite).toBeLessThan(6.3);
  });
  it('accepte les codes sans dièse et en minuscules', () => {
    expect(relativeLuminance('ffffff')).toBeCloseTo(1, 5);
  });
  it('refuse une couleur invalide', () => {
    expect(() => relativeLuminance('#FFF')).toThrow('Couleur invalide');
  });
});
