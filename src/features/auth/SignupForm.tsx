import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '../../components/ui/Button';
import { ApiError } from '../../lib/api';
import { defaultCountryIso } from '../../lib/countries';
import { MESSAGES } from '../../lib/messages';
import { sortedSectors } from '../../lib/sectors';
import { validateSignup, type SignupField, type SignupInput } from '../../lib/signup';
import { savePendingSignup, sendMagicLink } from './auth-actions';
import { CountryPicker } from './CountryPicker';
import { MailSentNotice } from './MailSentNotice';
import { INPUT_CLASS } from './MagicLinkForm';
import { ProblemAlert, type Problem } from './ProblemAlert';

const FIELD_ORDER: SignupField[] = ['firstName', 'lastName', 'email', 'phone', 'sector'];
const SECTORS = sortedSectors();

const initialInput = (): SignupInput => ({
  firstName: '',
  lastName: '',
  email: '',
  country: defaultCountryIso(typeof navigator === 'undefined' ? [] : navigator.languages),
  phone: '',
  sector: '',
});

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    // Même règle que les autres erreurs : texte blanc sur rouge (4,8:1 en clair comme en sombre).
    <p id={id} className="self-start rounded-xl bg-danger px-3 py-1.5 text-white">
      {message}
    </p>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}

// Formulaire « Créer un compte » : enregistre les informations côté serveur, puis envoie le lien magique.
export function SignupForm() {
  const [input, setInput] = useState<SignupInput>(initialInput);
  const [errors, setErrors] = useState<Partial<Record<SignupField, string>>>({});
  const [problem, setProblem] = useState<Problem | undefined>();
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const baseId = useId();
  const idOf = (field: SignupField) => `${baseId}-${field}`;
  const errorIdOf = (field: SignupField) => `${baseId}-${field}-erreur`;

  const update = (field: keyof SignupInput) => (value: string) => {
    setInput((previous) => ({ ...previous, [field]: value }));
  };

  // aria-invalid / aria-describedby : l'erreur est lue avec le champ.
  const a11y = (field: SignupField) => ({
    id: idOf(field),
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? errorIdOf(field) : undefined,
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProblem(undefined);
    const result = validateSignup(input);
    if (!result.ok) {
      setErrors(result.errors);
      const first = FIELD_ORDER.find((field) => result.errors[field]);
      if (first) document.getElementById(idOf(first))?.focus();
      return;
    }
    setErrors({});
    setSending(true);
    try {
      await savePendingSignup(input);
      await sendMagicLink(result.data.email, result.data.firstName);
      setSentTo(result.data.email);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setProblem({ message: MESSAGES.accountExists, link: { to: '/connexion', label: 'Se connecter' } });
      } else {
        setProblem({ message: error instanceof ApiError ? error.message : MESSAGES.unexpected });
      }
    } finally {
      setSending(false);
    }
  }

  if (sentTo) return <MailSentNotice email={sentTo} onReset={() => setSentTo(null)} />;

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field label="Prénom" htmlFor={idOf('firstName')}>
        <input
          {...a11y('firstName')}
          name="firstName"
          autoComplete="given-name"
          maxLength={200}
          value={input.firstName}
          onChange={(event) => update('firstName')(event.target.value)}
          className={INPUT_CLASS}
        />
        <FieldError id={errorIdOf('firstName')} message={errors.firstName} />
      </Field>

      <Field label="Nom" htmlFor={idOf('lastName')}>
        <input
          {...a11y('lastName')}
          name="lastName"
          autoComplete="family-name"
          maxLength={200}
          value={input.lastName}
          onChange={(event) => update('lastName')(event.target.value)}
          className={INPUT_CLASS}
        />
        <FieldError id={errorIdOf('lastName')} message={errors.lastName} />
      </Field>

      <Field label="Adresse e-mail" htmlFor={idOf('email')}>
        <input
          {...a11y('email')}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={200}
          value={input.email}
          onChange={(event) => update('email')(event.target.value)}
          className={INPUT_CLASS}
        />
        <FieldError id={errorIdOf('email')} message={errors.email} />
      </Field>

      <Field label="Téléphone" htmlFor={idOf('phone')}>
        <div className="flex gap-2">
          <CountryPicker value={input.country} onChange={update('country')} />
          <input
            {...a11y('phone')}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            maxLength={30}
            value={input.phone}
            onChange={(event) => update('phone')(event.target.value)}
            className={`${INPUT_CLASS} min-w-0 flex-1 tabular-nums`}
          />
        </div>
        <FieldError id={errorIdOf('phone')} message={errors.phone} />
      </Field>

      <Field label="Secteur d'activité" htmlFor={idOf('sector')}>
        <select
          {...a11y('sector')}
          name="sector"
          value={input.sector}
          onChange={(event) => update('sector')(event.target.value)}
          className={INPUT_CLASS}
        >
          <option value="" disabled>
            Choisis ton secteur
          </option>
          {SECTORS.map((sector) => (
            <option key={sector.code} value={sector.code}>
              {sector.label}
            </option>
          ))}
        </select>
        <FieldError id={errorIdOf('sector')} message={errors.sector} />
      </Field>

      {problem && <ProblemAlert problem={problem} />}
      <Button type="submit" disabled={sending}>
        {sending ? 'Envoi…' : 'Créer mon compte'}
      </Button>
    </form>
  );
}
