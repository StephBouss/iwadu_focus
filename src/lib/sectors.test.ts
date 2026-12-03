import { describe, expect, it } from 'vitest';
import { SECTOR_CODES, SECTOR_LABELS, isSectorCode, sectorLabel, sortedSectors } from './sectors';

describe('secteurs', () => {
  it('garde les 16 codes stables de la spec', () => {
    expect(SECTOR_CODES).toEqual([
      'agence_communication', 'banque_finance', 'cabinet_comptable', 'btp', 'sante', 'education', 'commerce', 'tech',
      'administration', 'ong', 'agriculture', 'transport', 'immobilier', 'hotellerie', 'industrie', 'autre',
    ]);
    expect(SECTOR_LABELS.tech).toBe('Tech / numérique');
    expect(SECTOR_LABELS.administration).toBe('Administration publique');
  });

  it("trie par ordre alphabétique français, « Autre » en dernier", () => {
    expect(sortedSectors().map((sector) => sector.label)).toEqual([
      'Administration publique', 'Agence de communication', 'Agriculture', 'Banque / finance', 'BTP', 'Cabinet comptable',
      'Commerce', 'Éducation', 'Hôtellerie', 'Immobilier', 'Industrie', 'ONG', 'Santé', 'Tech / numérique', 'Transport', 'Autre',
    ]);
  });

  it('reconnaît les codes et donne le libellé', () => {
    expect(isSectorCode('btp')).toBe(true);
    expect(isSectorCode('BTP')).toBe(false);
    expect(isSectorCode('')).toBe(false);
    expect(sectorLabel('sante')).toBe('Santé');
    expect(sectorLabel('inconnu')).toBeNull();
    expect(sectorLabel(null)).toBeNull();
  });
});
