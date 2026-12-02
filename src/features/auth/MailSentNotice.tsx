import { Button } from '../../components/ui/Button';

// Écran « Regarde ta boîte mail », commun à la connexion et à la création de compte.
export function MailSentNotice({ email, onReset }: { email: string; onReset: () => void }) {
  return (
    <div role="status" className="flex flex-col gap-4">
      <p className="font-semibold">Regarde ta boîte mail</p>
      <p className="text-fg-muted">
        Nous avons envoyé un lien à <strong className="break-words text-fg">{email}</strong>. Ouvre-le sur cet appareil, dans ce
        navigateur. Il est valable quelques minutes.
      </p>
      <Button variant="secondary" onClick={onReset}>
        Utiliser une autre adresse
      </Button>
    </div>
  );
}
