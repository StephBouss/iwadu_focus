import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { ApiError } from '../../lib/api';
import { normalizeEmail } from '../../lib/email';
import { MESSAGES } from '../../lib/messages';
import { accountExists, sendMagicLink } from './auth-actions';
import { MailSentNotice } from './MailSentNotice';
import { ProblemAlert, type Problem } from './ProblemAlert';

export const INPUT_CLASS = 'glass-tile min-h-11 w-full rounded-2xl px-4 text-base font-normal text-fg';

// Connexion par lien magique. La création de compte a son propre formulaire (SignupForm).
export function MagicLinkForm({ initialProblem }: { initialProblem?: Problem }) {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Problem | undefined>(initialProblem);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProblem(undefined);
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail) {
      setProblem({ message: MESSAGES.invalidEmail });
      return;
    }
    setSending(true);
    try {
      if (!(await accountExists(cleanEmail))) {
        setProblem({ message: MESSAGES.noAccount, link: { to: '/inscription', label: 'Créer un compte' } });
        return;
      }
      await sendMagicLink(cleanEmail);
      setSentTo(cleanEmail);
    } catch (error) {
      setProblem({ message: error instanceof ApiError ? error.message : MESSAGES.unexpected });
    } finally {
      setSending(false);
    }
  }

  if (sentTo) return <MailSentNotice email={sentTo} onReset={() => setSentTo(null)} />;

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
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
      {problem && <ProblemAlert problem={problem} />}
      <Button type="submit" disabled={sending}>
        {sending ? 'Envoi…' : 'Recevoir mon lien'}
      </Button>
    </form>
  );
}
