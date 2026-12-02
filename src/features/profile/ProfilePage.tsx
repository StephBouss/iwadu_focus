import { GlassCard } from '../../components/ui/GlassCard';
import { Logo } from '../../components/ui/Logo';

export function ProfilePage() {
  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Profil</h1>
      <GlassCard className="flex flex-col gap-2">
        <Logo />
        <p className="text-fg-muted">Ton profil arrivera à l'étape 1C.</p>
      </GlassCard>
    </>
  );
}
