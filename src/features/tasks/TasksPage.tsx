import { EmptyState } from '../../components/ui/EmptyState';
import { Panel } from '../../components/ui/Panel';

export function TasksPage() {
  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Tâches</h1>
      <Panel>
        <EmptyState title="Aucune tâche pour l'instant." message="Les tâches que tu ajoutes apparaîtront ici." />
      </Panel>
    </>
  );
}
