import { Link } from 'react-router';
import { AuthLayout } from './AuthLayout';
import { SignupForm } from './SignupForm';

export function SignupPage() {
  return (
    <AuthLayout title="Créer un compte">
      <SignupForm />
      <p className="text-fg-muted">
        Déjà un compte ?{' '}
        <Link to="/connexion" className="inline-flex min-h-11 items-center font-semibold text-fg underline">
          Se connecter
        </Link>
      </p>
    </AuthLayout>
  );
}
