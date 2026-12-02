import { describe, expect, it } from 'vitest';
import { SIGNUP_MESSAGES, SignupRequestSchema, validateSignup, type SignupInput } from './signup';

const VALID: SignupInput = {
  firstName: '  Awa ',
  lastName: 'Ndong',
  email: ' Awa@Gmail.COM ',
  country: 'GA',
  phone: '06 12 34 56',
  sector: 'agence_communication',
};

describe('validateSignup', () => {
  it('nettoie les valeurs valides', () => {
    expect(validateSignup(VALID)).toEqual({
      ok: true,
      data: { email: 'awa@gmail.com', firstName: 'Awa', lastName: 'Ndong', phone: '+24106123456', sector: 'agence_communication' },
    });
  });

  it('donne le message de la spec sous chaque champ', () => {
    const result = validateSignup({ firstName: ' ', lastName: '', email: 'awa@', country: 'GA', phone: '', sector: '' });
    expect(result).toEqual({
      ok: false,
      errors: {
        firstName: 'Indique ton prénom.',
        lastName: 'Indique ton nom.',
        email: 'Indique une adresse e-mail valide.',
        phone: 'Indique ton numéro de téléphone.',
        sector: 'Choisis ton secteur.',
      },
    });
  });

  it('refuse un numéro invalide, un pays inconnu et un secteur inconnu', () => {
    expect(validateSignup({ ...VALID, phone: '12' })).toEqual({ ok: false, errors: { phone: SIGNUP_MESSAGES.invalidPhone } });
    expect(validateSignup({ ...VALID, country: 'ZZ' })).toEqual({ ok: false, errors: { phone: SIGNUP_MESSAGES.invalidPhone } });
    expect(validateSignup({ ...VALID, sector: 'pirate' })).toEqual({ ok: false, errors: { sector: SIGNUP_MESSAGES.missingSector } });
  });

  it('accepte 60 caractères pour le prénom et le nom, pas 61', () => {
    expect(validateSignup({ ...VALID, firstName: 'a'.repeat(60), lastName: ` ${'b'.repeat(60)} ` }).ok).toBe(true);
    expect(validateSignup({ ...VALID, firstName: 'a'.repeat(61) })).toEqual({ ok: false, errors: { firstName: SIGNUP_MESSAGES.missingFirstName } });
    expect(validateSignup({ ...VALID, lastName: 'b'.repeat(61) })).toEqual({ ok: false, errors: { lastName: SIGNUP_MESSAGES.missingLastName } });
  });
});

describe('SignupRequestSchema', () => {
  it('accepte un corps complet', () => {
    expect(SignupRequestSchema.safeParse(VALID).success).toBe(true);
  });
  it('refuse un champ manquant, un type faux ou une chaîne démesurée', () => {
    expect(SignupRequestSchema.safeParse({ ...VALID, sector: undefined }).success).toBe(false);
    expect(SignupRequestSchema.safeParse({ ...VALID, phone: 612345 }).success).toBe(false);
    expect(SignupRequestSchema.safeParse({ ...VALID, firstName: 'a'.repeat(500) }).success).toBe(false);
    expect(SignupRequestSchema.safeParse(null).success).toBe(false);
  });
});
