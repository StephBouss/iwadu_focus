import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/Button';
import { ApiError } from '../../lib/api';
import { normalizeEmail, normalizeName } from '../../lib/email';
import { MESSAGES } from '../../lib/messages';
import { accountExists, sendMagicLink } from './auth-actions';

type Mode = 'signin' | 'signup';
export type Problem = { message: string; link?: { to: string; label: string } };

const INPUT_CLASS = 'glass-tile min-h-11 w-full rounded-2xl px-4 text-base font-normal text-fg';

export function MagicLinkForm({ mode, initialProblem }: { mode: Mode; initialProblem?: Problem }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Problem | undefined>(initialProblem);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProblem(undefined);
    const cleanName = mode === 'signup' ? normalizeName(name) : null;
    if (mode === 'signup' && !cleanName) {
      setProblem({ message: MESSAGES.missingName });
      return;
    }
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail) {
      setProblem({ message: MESSAGES.invalidEmail });
      return;
    }
    setSending(true);
    try {
      const exists = await accountExists(cleanEmail);
      if (mode === 'signin' && !exists) {
        setProblem({ message: MESSAGES.noAccount, link: { to: '/inscription', label: 'Créer un compte' } });
        return;
      }
      if (mode === 'signup' && exists) {
        setProblem({ message: MESSAGES.accountExists, link: { to: '/connexion', label: 'Se connecter' } });
        return;
      }
      await sendMagicLink(cleanEmail, cleanName ?? undefined);
      setSentTo(cleanEmail);
    } catch (error) {
      setProblem({ message: error instanceof ApiError ? error.message : MESSAGES.unexpected });
    } finally {
      setSending(false);
    }
  }

  if (sentTo) {
    return (
      <div role="status" className="flex flex-col gap-4">
        <p className="font-semibold">Regarde ta boîte mail</p>
        <p className="text-fg-muted">
          Nous avons envoyé un lien à <strong className="break-words text-fg">{sentTo}</strong>. Ouvre-le sur cet appareil, dans ce
          navigateur. Il est valable quelques minutes.
        </p>
        <Button variant="secondary" onClick={() => setSentTo(null)}>
          Utiliser une autre adresse
        </Button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      {mode === 'signup' && (
        <label className="flex flex-col gap-1.5 font-medium">
          Prénom
          <input
            name="name"
            autoComplete="given-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={INPUT_CLASS}
          />
        </label>
      )}
      <label className="flex flex-col gap-1.5 font-medium">
        Adresse e-mail
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={INPUT_CLASS}
        />
      </label>
      {problem && (
        <div role="alert" className="flex flex-wrap items-center gap-x-2 rounded-2xl bg-danger px-4 py-3 text-white">
          <span>{problem.message}</span>
          {problem.link && (
            <Link to={problem.link.to} className="inline-flex min-h-11 items-center font-semibold underline">
              {problem.link.label}
            </Link>
          )}
        </div>
      )}
      <Button type="submit" disabled={sending}>
        {sending ? 'Envoi…' : mode === 'signup' ? 'Créer mon compte' : 'Recevoir mon lien'}
      </Button>
    </form>
  );
}
