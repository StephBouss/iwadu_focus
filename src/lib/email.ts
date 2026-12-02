import { z } from 'zod';

const EmailSchema = z.email();

// Nettoie une adresse saisie (espaces, majuscules). Renvoie null si elle n'est pas valide.
export function normalizeEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  return EmailSchema.safeParse(email).success ? email : null;
}

// Nettoie un prénom saisi. Renvoie null s'il est vide ou trop long.
export function normalizeName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, ' ');
  return name.length > 0 && name.length <= 80 ? name : null;
}
