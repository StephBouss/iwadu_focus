import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassSheet } from '../../components/ui/GlassSheet';
import { Panel } from '../../components/ui/Panel';
import { useCurrentUser } from '../auth/current-user';
import { DayHeader } from './DayHeader';

export function TodayPage() {
  const { user } = useCurrentUser();
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Valeurs provisoires jusqu'à l'étape 2 (tâches) : journée calme, 8 h − 2 h d'imprévus. */}
      <DayHeader name={user.name} estimatedMinutes={0} overdueCount={0} availableMinutes={360} />
      <Panel>
        <EmptyState
          title="Rien d'urgent aujourd'hui."
          message="Ajoute une tâche ou dicte-la."
          action={<Button onClick={() => setOpen(true)}>Ajouter une tâche</Button>}
        />
      </Panel>
      <GlassSheet open={open} onClose={() => setOpen(false)} title="Ajouter une tâche">
        <p>La création de tâches arrive à l'étape 2.</p>
      </GlassSheet>
    </>
  );
}
