import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassSheet } from '../../components/ui/GlassSheet';

export function TodayPage() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Ma journée</h1>
      <EmptyState
        title="Rien d'urgent aujourd'hui."
        message="Ajoute une tâche ou dicte-la."
        action={<Button onClick={() => setOpen(true)}>Ajouter une tâche</Button>}
      />
      <GlassSheet open={open} onClose={() => setOpen(false)} title="Ajouter une tâche">
        <p>La création de tâches arrive à l'étape 2.</p>
      </GlassSheet>
    </>
  );
}
