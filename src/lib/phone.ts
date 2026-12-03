import { COUNTRIES, findCountry } from './countries.js';

export type PhoneResult = { ok: true; e164: string } | { ok: false; reason: 'missing' | 'invalid' };

const MIN_DIGITS = 4;
const MAX_DIGITS = 14;
const E164_MAX_DIGITS = 15;

// Numéro saisi → format E.164 (+24106123456). Pas de bibliothèque : on retire espaces, points, tirets
// et parenthèses, puis un éventuel 0 de tête (sauf pays où il fait partie du numéro international).
export function normalizePhone(iso: string, raw: string): PhoneResult {
  const compact = raw.replace(/[\s.\-()]/g, '');
  if (!compact) return { ok: false, reason: 'missing' };
  const country = findCountry(iso);
  if (!country || !/^[0-9]+$/.test(compact)) return { ok: false, reason: 'invalid' };
  const national = country.keepLeadingZero ? compact : compact.replace(/^0/, '');
  if (national.length < MIN_DIGITS || national.length > MAX_DIGITS) return { ok: false, reason: 'invalid' };
  if (country.dial.length + national.length > E164_MAX_DIGITS) return { ok: false, reason: 'invalid' };
  return { ok: true, e164: `+${country.dial}${national}` };
}

const DIALS = [...new Set(COUNTRIES.map((country) => country.dial))].sort((a, b) => b.length - a.length);

// +24106123456 → « +241 06 12 34 56 » : indicatif, puis le numéro par paires depuis la fin.
export function formatPhone(e164: string): string {
  const match = /^\+([0-9]+)$/.exec(e164);
  const digits = match?.[1];
  const dial = digits ? DIALS.find((candidate) => digits.startsWith(candidate)) : undefined;
  if (!digits || !dial) return e164;
  const national = digits.slice(dial.length);
  const groups: string[] = [];
  for (let end = national.length; end > 0; end -= 2) groups.unshift(national.slice(Math.max(0, end - 2), end));
  return `+${dial} ${groups.join(' ')}`;
}
