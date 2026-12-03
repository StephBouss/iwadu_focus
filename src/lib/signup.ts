import { z } from 'zod';
import { normalizeEmail } from './email.js';
import { MESSAGES } from './messages.js';
import { normalizePhone } from './phone.js';
import { isSectorCode, type SectorCode } from './sectors.js';

// Formulaire « Créer un compte » : mêmes règles dans le navigateur et dans l'API.
export const SIGNUP_MESSAGES = {
  missingFirstName: MESSAGES.missingName,
  missingLastName: MESSAGES.missingLastName,
  invalidEmail: MESSAGES.signupInvalidEmail,
  missingPhone: MESSAGES.missingPhone,
  invalidPhone: MESSAGES.invalidPhone,
  missingSector: MESSAGES.missingSector,
} as const;

// Corps de POST /api/signup/pending : des chaînes bornées ; le détail est vérifié par validateSignup.
const field = z.string().max(200);
export const SignupRequestSchema = z.object({
  firstName: field,
  lastName: field,
  email: field,
  country: z.string().max(2),
  phone: field,
  sector: z.string().max(40),
});

export type SignupInput = z.infer<typeof SignupRequestSchema>;
export type SignupField = Exclude<keyof SignupInput, 'country'>;
export type PendingSignup = { email: string; firstName: string; lastName: string; phone: string; sector: SectorCode };
export type SignupValidation = { ok: true; data: PendingSignup } | { ok: false; errors: Partial<Record<SignupField, string>> };

export const NAME_MAX_LENGTH = 60;

function cleanName(raw: string): string | null {
  const name = raw.trim();
  return name.length > 0 && name.length <= NAME_MAX_LENGTH ? name : null;
}

export function validateSignup(input: SignupInput): SignupValidation {
  const errors: Partial<Record<SignupField, string>> = {};
  const firstName = cleanName(input.firstName);
  if (!firstName) errors.firstName = SIGNUP_MESSAGES.missingFirstName;
  const lastName = cleanName(input.lastName);
  if (!lastName) errors.lastName = SIGNUP_MESSAGES.missingLastName;
  const email = normalizeEmail(input.email);
  if (!email) errors.email = SIGNUP_MESSAGES.invalidEmail;
  const phone = normalizePhone(input.country, input.phone);
  if (!phone.ok) errors.phone = phone.reason === 'missing' ? SIGNUP_MESSAGES.missingPhone : SIGNUP_MESSAGES.invalidPhone;
  const sector = input.sector;
  if (!isSectorCode(sector)) errors.sector = SIGNUP_MESSAGES.missingSector;

  if (!firstName || !lastName || !email || !phone.ok || !isSectorCode(sector)) return { ok: false, errors };
  return { ok: true, data: { email, firstName, lastName, phone: phone.e164, sector } };
}
