import { Panel } from '../../components/ui/Panel';
import { QuadrantCard } from '../../components/ui/QuadrantCard';
import { QUADRANTS } from '../../lib/types';

export function MatrixPage() {
  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Matrice</h1>
      <Panel>
        <div className="grid grid-cols-2 gap-2 min-[22.5rem]:gap-3 lg:grid-cols-4">
          {QUADRANTS.map((quadrant) => (
            <QuadrantCard key={quadrant} quadrant={quadrant} count={0}>
              <p className="text-sm">Aucune tâche</p>
            </QuadrantCard>
          ))}
        </div>
      </Panel>
    </>
  );
}
