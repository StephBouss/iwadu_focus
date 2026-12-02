// Secteurs d'activité (le « Domaine » de F01). Les codes sont stables : ils sont stockés en base.
export const SECTOR_CODES = [
  'agence_communication',
  'banque_finance',
  'cabinet_comptable',
  'btp',
  'sante',
  'education',
  'commerce',
  'tech',
  'administration',
  'ong',
  'agriculture',
  'transport',
  'immobilier',
  'hotellerie',
  'industrie',
  'autre',
] as const;

export type SectorCode = (typeof SECTOR_CODES)[number];

export const SECTOR_LABELS: Record<SectorCode, string> = {
  agence_communication: 'Agence de communication',
  banque_finance: 'Banque / finance',
  cabinet_comptable: 'Cabinet comptable',
  btp: 'BTP',
  sante: 'Santé',
  education: 'Éducation',
  commerce: 'Commerce',
  tech: 'Tech / numérique',
  administration: 'Administration publique',
  ong: 'ONG',
  agriculture: 'Agriculture',
  transport: 'Transport',
  immobilier: 'Immobilier',
  hotellerie: 'Hôtellerie',
  industrie: 'Industrie',
  autre: 'Autre',
};

export function isSectorCode(value: string): value is SectorCode {
  return (SECTOR_CODES as readonly string[]).includes(value);
}

// Ordre alphabétique français ; « Autre » toujours en dernier.
export function sortedSectors(): { code: SectorCode; label: string }[] {
  return SECTOR_CODES.map((code) => ({ code, label: SECTOR_LABELS[code] })).sort((a, b) => {
    if (a.code === 'autre') return 1;
    if (b.code === 'autre') return -1;
    return a.label.localeCompare(b.label, 'fr');
  });
}

export function sectorLabel(code: string | null): string | null {
  return code !== null && isSectorCode(code) ? SECTOR_LABELS[code] : null;
}
