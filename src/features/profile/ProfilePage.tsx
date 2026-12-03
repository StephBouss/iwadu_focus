import { Button } from '../../components/ui/Button';
import { GlassCard } from '../../components/ui/GlassCard';
import { Panel } from '../../components/ui/Panel';
import { useCurrentUser } from '../auth/current-user';
import { useSignOut } from '../auth/use-sign-out';
import { cx } from '../../lib/cx';
import { NOT_PROVIDED, profileDetails } from './profile-details';

export function ProfilePage() {
  const me = useCurrentUser();
  const { signOut, pending, error } = useSignOut();

  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Profil</h1>
      <Panel>
        <GlassCard className="flex flex-col gap-4">
          <dl className="flex min-w-0 flex-col gap-3">
            {profileDetails(me).map((detail) => (
              <div key={detail.label} className="min-w-0">
                <dt className="text-fg-muted">{detail.label}</dt>
                <dd className={cx('break-words', detail.value === NOT_PROVIDED ? 'text-fg-muted' : 'font-semibold tabular-nums')}>
                  {detail.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-fg-muted">Tes 3 questions métier arriveront à l'étape 1C.</p>
          {error && (
            <p role="alert" className="rounded-2xl bg-danger px-4 py-3 text-white">
              {error}
            </p>
          )}
          <Button variant="secondary" onClick={signOut} disabled={pending}>
            {pending ? 'Déconnexion…' : 'Se déconnecter'}
          </Button>
        </GlassCard>
      </Panel>
    </>
  );
}
