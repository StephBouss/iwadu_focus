import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { QUADRANT_LABELS } from '../../lib/labels';
import type { Quadrant } from '../../lib/types';
import { IconUser } from './icons';

const QUADRANT_CLASSES: Record<Quadrant, string> = {
  do: 'surface-light bg-attention',
  plan: 'glass-tile border-2 border-attention',
  delegate: 'glass-strong surface-dark',
  later: 'glass-tile text-fg-muted',
};

type QuadrantCardProps = { quadrant: Quadrant; count?: number; children?: ReactNode; className?: string };

export function QuadrantCard({ quadrant, count, children, className }: QuadrantCardProps) {
  return (
    <section className={cx('flex min-h-40 min-w-0 flex-col gap-3 rounded-2xl p-3 sm:p-4', QUADRANT_CLASSES[quadrant], className)}>
      <header className="flex items-start justify-between gap-2">
        <h2 className="flex min-w-0 items-center gap-1.5 text-sm font-semibold leading-snug min-[22.5rem]:text-base">
          {quadrant === 'delegate' && <IconUser className="size-4 shrink-0 min-[22.5rem]:size-5" />}
          {QUADRANT_LABELS[quadrant]}
        </h2>
        {count !== undefined && <span className="shrink-0 text-sm font-semibold tabular-nums">{count}</span>}
      </header>
      <div className="flex flex-1 flex-col gap-2">{children}</div>
    </section>
  );
}
