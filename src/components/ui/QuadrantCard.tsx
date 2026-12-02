import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { QUADRANT_LABELS } from '../../lib/labels';
import type { Quadrant } from '../../lib/types';
import { IconUser } from './icons';

const QUADRANT_CLASSES: Record<Quadrant, string> = {
  do: 'surface-light rounded-[20px] bg-attention',
  plan: 'glass border-2 border-attention',
  delegate: 'glass-strong surface-dark',
  later: 'glass text-fg-muted',
};

type QuadrantCardProps = { quadrant: Quadrant; count?: number; children?: ReactNode; className?: string };

export function QuadrantCard({ quadrant, count, children, className }: QuadrantCardProps) {
  return (
    <section className={cx('flex min-h-40 flex-col gap-3 p-4', QUADRANT_CLASSES[quadrant], className)}>
      <header className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          {quadrant === 'delegate' && <IconUser className="size-5" />}
          {QUADRANT_LABELS[quadrant]}
        </h2>
        {count !== undefined && <span className="text-sm font-semibold tabular-nums">{count}</span>}
      </header>
      <div className="flex flex-1 flex-col gap-2">{children}</div>
    </section>
  );
}
