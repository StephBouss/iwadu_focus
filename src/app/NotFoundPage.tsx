import { Link } from 'react-router';
import { EmptyState } from '../components/ui/EmptyState';
import { Panel } from '../components/ui/Panel';

export function NotFoundPage() {
  return (
    <Panel>
      <EmptyState
        title="Page introuvable"
        message="Cette adresse ne mène nulle part."
        action={
          <Link to="/" className="inline-flex min-h-11 items-center rounded-2xl bg-success-strong px-5 font-semibold text-white">
            Revenir à Ma journée
          </Link>
        }
      />
    </Panel>
  );
}
