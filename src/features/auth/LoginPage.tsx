import { Link, useSearchParams } from 'react-router';
import { MESSAGES } from '../../lib/messages';
import { AuthLayout } from './AuthLayout';
import { MagicLinkForm } from './MagicLinkForm';

export function LoginPage() {
  const [params] = useSearchParams();
  const linkProblem = params.get('erreur') === 'lien' ? { message: MESSAGES.linkInvalid } : undefined;
  return (
    <AuthLayout title="Se connecter">
      <MagicLinkForm mode="signin" initialProblem={linkProblem} />
      <p className="text-fg-muted">
        Pas encore de compte ?{' '}
        <Link to="/inscription" className="inline-flex min-h-11 items-center font-semibold text-fg underline">
          Créer un compte
        </Link>
      </p>
    </AuthLayout>
  );
}
