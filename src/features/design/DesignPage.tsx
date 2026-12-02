import { useState, type ReactNode } from 'react';
import { ProgressRing } from '../../components/charts/ProgressRing';
import { QuadrantDonut } from '../../components/charts/QuadrantDonut';
import { Sparkline } from '../../components/charts/Sparkline';
import { TimeBar } from '../../components/charts/TimeBar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassCard } from '../../components/ui/GlassCard';
import { GlassSheet } from '../../components/ui/GlassSheet';
import { MicButton } from '../../components/ui/MicButton';
import { Panel } from '../../components/ui/Panel';
import { QuadrantCard } from '../../components/ui/QuadrantCard';
import { Skeleton } from '../../components/ui/Skeleton';
import { StatusChip } from '../../components/ui/StatusChip';
import { TaskCard } from '../../components/ui/TaskCard';
import { contrastRatio } from '../../lib/color';
import { cx } from '../../lib/cx';
import { formatFcfa } from '../../lib/format';
import { QUADRANTS, TASK_STATUSES, type Quadrant, type TaskStatus } from '../../lib/types';
import { ThemeSwitch } from './ThemeSwitch';

type Swatch = { name: string; hex: string; meaning: string; className: string; fg: string; bg: string };

const SWATCHES: Swatch[] = [
  { name: 'Attention', hex: '#FFC21A', meaning: "À faire aujourd'hui, échéance proche, en validation, arbitrage", className: 'bg-attention text-ink', fg: '#091C18', bg: '#FFC21A' },
  { name: 'Attention (texte)', hex: '#8A5A00', meaning: 'Texte « attention » sur fond clair', className: 'bg-white text-attention-text', fg: '#8A5A00', bg: '#FFFFFF' },
  { name: 'Danger', hex: '#DC2626', meaning: 'En retard, bloquée, conflit, erreur, suppression', className: 'bg-danger text-white', fg: '#FFFFFF', bg: '#DC2626' },
  { name: 'Succès', hex: '#16A34A', meaning: 'Terminée, validée, succès (icônes et pastilles)', className: 'bg-success text-ink', fg: '#091C18', bg: '#16A34A' },
  { name: 'Succès fort', hex: '#15803D', meaning: 'Boutons Valider et Créer', className: 'bg-success-strong text-white', fg: '#FFFFFF', bg: '#15803D' },
  { name: 'Encre', hex: '#091C18', meaning: 'Texte, icônes, logo', className: 'bg-ink text-white', fg: '#FFFFFF', bg: '#091C18' },
];

function formatRatio(ratio: number): string {
  return `${ratio.toFixed(1).replace('.', ',')}:1`;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function DesignPage() {
  const [taskStatus, setTaskStatus] = useState<TaskStatus>('in_progress');
  const [landing, setLanding] = useState<{ quadrant: Quadrant; count: number }>({ quadrant: 'do', count: 0 });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [replay, setReplay] = useState(0);

  function classify() {
    setLanding((prev) => {
      const index = QUADRANTS.indexOf(prev.quadrant);
      const next = QUADRANTS[(index + 1) % QUADRANTS.length] ?? 'do';
      return { quadrant: next, count: prev.count + 1 };
    });
  }

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">Système visuel</h1>
        <p className="text-fg-muted">Page visible seulement en développement.</p>
        <ThemeSwitch />
      </header>

      <Section title="Couleurs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SWATCHES.map((s) => (
            <div key={s.name} className={cx('flex flex-col gap-1 rounded-[20px] p-4', s.className)}>
              <span className="font-semibold">{s.name}</span>
              <span className="text-sm tabular-nums">
                {s.hex} · contraste {formatRatio(contrastRatio(s.fg, s.bg))}
              </span>
              <span className="text-sm">{s.meaning}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Panneau et cartes">
        <p className="text-fg-muted">Le panneau floute et regroupe ; les cartes posées dedans restent nettes. Utilise le choix du thème en haut pour voir le mode sombre.</p>
        <Panel className="grid gap-3 sm:grid-cols-3">
          <GlassCard>Carte : posée dans un panneau, sans flou.</GlassCard>
          <GlassCard>Deuxième carte du même panneau.</GlassCard>
          <div className="glass-strong surface-dark rounded-2xl p-5">Verre foncé : quadrant Déléguer.</div>
        </Panel>
      </Section>

      <Section title="Boutons">
        <div className="flex flex-wrap gap-3">
          <Button>Valider</Button>
          <Button variant="secondary">Annuler</Button>
          <Button variant="danger">Supprimer</Button>
          <Button disabled>Indisponible</Button>
        </div>
      </Section>

      <Section title="Badges et statuts">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="attention">Échéance demain</Badge>
          <Badge tone="danger">En retard</Badge>
          <Badge tone="danger">Bloquée</Badge>
          <Badge tone="success">Validée</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {TASK_STATUSES.map((status) => (
            <StatusChip key={status} status={status} />
          ))}
        </div>
      </Section>

      <Section title="Cartes de tâche">
        <Panel className="grid gap-3 lg:grid-cols-3">
          <TaskCard
            title="Carte de visite client Ogooué"
            dueLabel="Vendredi"
            status="todo"
            details={<p>Graphisme · {formatFcfa(25000)}</p>}
          />
          <TaskCard title="Relancer le devis du client" dueLabel="Hier" status="in_review" overdue />
          <TaskCard
            title="Préparer la réunion d'équipe"
            dueLabel="Aujourd'hui, 15 h"
            status={taskStatus}
            onComplete={() => setTaskStatus('done')}
          />
        </Panel>
        <Button variant="secondary" className="self-start" onClick={() => setTaskStatus('in_progress')}>
          Réinitialiser la tâche
        </Button>
      </Section>

      <Section title="Quadrants">
        <Panel className="grid grid-cols-2 gap-2 min-[22.5rem]:gap-3 lg:grid-cols-4">
          {QUADRANTS.map((quadrant) => (
            <QuadrantCard key={quadrant} quadrant={quadrant} count={landing.quadrant === quadrant ? 1 : 0}>
              {landing.quadrant === quadrant ? (
                <TaskCard key={landing.count} className="animate-land" title="Nouvelle tâche classée" status="todo" />
              ) : (
                <p className="text-sm">Aucune tâche</p>
              )}
            </QuadrantCard>
          ))}
        </Panel>
        <Button variant="secondary" className="self-start" onClick={classify}>
          Classer une tâche
        </Button>
      </Section>

      <Section title="Graphiques">
        <Panel key={replay} className="grid gap-3 sm:grid-cols-2">
          <GlassCard className="flex flex-wrap justify-around gap-4">
            <ProgressRing done={3} planned={5} label="En cours" />
            <ProgressRing done={4} planned={4} label="Journée finie" />
          </GlassCard>
          <GlassCard className="flex flex-col gap-4">
            <TimeBar estimatedMinutes={240} availableMinutes={360} />
            <TimeBar estimatedMinutes={330} availableMinutes={360} />
            <TimeBar estimatedMinutes={420} availableMinutes={360} />
          </GlassCard>
          <GlassCard>
            <QuadrantDonut counts={{ do: 3, plan: 2, delegate: 1, later: 2 }} label="Répartition par quadrant" />
          </GlassCard>
          <GlassCard>
            <Sparkline values={[2, 4, 3, 5, 6, 4, 7]} label="Tâches terminées sur 7 jours" />
          </GlassCard>
        </Panel>
        <Button variant="secondary" className="self-start" onClick={() => setReplay((r) => r + 1)}>
          Rejouer les animations
        </Button>
      </Section>

      <Section title="Animations">
        <div className="flex flex-wrap items-center gap-4">
          <Button variant="secondary" onClick={() => setSheetOpen(true)}>
            Ouvrir la feuille
          </Button>
          <MicButton recording={recording} onClick={() => setRecording((r) => !r)} />
          <span className="text-sm text-fg-muted">{recording ? 'Enregistrement simulé : touche pour arrêter.' : 'Touche le micro pour voir l’onde.'}</span>
        </div>
        <GlassSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Feuille en verre">
          <p>Sur téléphone, elle glisse du bas. Sur ordinateur, elle s'ouvre au centre.</p>
        </GlassSheet>
      </Section>

      <Section title="Chargement">
        <Panel role="status" className="gap-2">
          <span className="sr-only">Chargement…</span>
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </Panel>
      </Section>

      <Section title="État vide">
        <Panel>
          <EmptyState title="Rien d'urgent aujourd'hui." message="Ajoute une tâche ou dicte-la." action={<Button>Ajouter une tâche</Button>} />
        </Panel>
      </Section>
    </div>
  );
}
