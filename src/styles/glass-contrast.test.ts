import { describe, expect, it } from 'vitest';
import { contrastRatio, mix } from '../lib/color';

const WHITE = '#FFFFFF';
const INK = '#091C18';
const MUTED_LIGHT = '#3E4C48';

describe('contraste sur le verre à deux niveaux', () => {
  // Pire cas clair : tache rose (la plus foncée), panneau au plus transparent (16 %), carte à 55 %.
  const lightTile = mix(mix('#FBC9C9', WHITE, 0.16), WHITE, 0.55);
  // Pire cas sombre : tache rose à 12 % sur l'encre, panneau à 10 %, carte à 8 %.
  const darkTile = mix(mix(mix(INK, '#FBC9C9', 0.12), WHITE, 0.1), WHITE, 0.08);

  it('garde le texte secondaire clair à au moins 4,5:1', () => {
    expect(contrastRatio(MUTED_LIGHT, lightTile)).toBeGreaterThanOrEqual(4.5);
  });
  it("garde l'encre à au moins 7:1 en clair", () => {
    expect(contrastRatio(INK, lightTile)).toBeGreaterThanOrEqual(7);
  });
  it('garde le texte secondaire sombre (blanc à 72 %) à au moins 4,5:1', () => {
    expect(contrastRatio(mix(darkTile, WHITE, 0.72), darkTile)).toBeGreaterThanOrEqual(4.5);
  });
  it('garde le blanc à au moins 7:1 en sombre', () => {
    expect(contrastRatio(WHITE, darkTile)).toBeGreaterThanOrEqual(7);
  });
  it('reste lisible sur les cartes de secours opaques', () => {
    expect(contrastRatio(MUTED_LIGHT, WHITE)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(mix('#1A3A33', WHITE, 0.72), '#1A3A33')).toBeGreaterThanOrEqual(4.5);
  });
});
