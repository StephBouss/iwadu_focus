import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import type { TaskStatus } from '../../lib/types';
import { Badge } from './Badge';
import { IconCheck } from './icons';
import { StatusChip } from './StatusChip';

export type TaskCardProps = {
  title: string;
  dueLabel?: string;
  status: TaskStatus;
  overdue?: boolean;
  blocked?: boolean;
  details?: ReactNode;
  onComplete?: () => void;
  className?: string;
};

export function TaskCard({ title, dueLabel, status, overdue = false, blocked = false, details, onComplete, className }: TaskCardProps) {
  const done = status === 'done';
  return (
    <article className={cx('glass flex flex-col gap-2 p-4', className)}>
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onComplete}
          disabled={!onComplete || done}
          aria-label={done ? 'Tâche terminée' : 'Marquer comme terminée'}
          className={cx(
            'grid size-11 shrink-0 place-items-center rounded-full border-2',
            done ? 'border-success bg-success text-ink' : 'border-fg/40 text-transparent',
          )}
        >
          {done ? <IconCheck key="done" className="animate-check size-6" /> : <IconCheck className="size-5" />}
        </button>
        <div className="min-w-0 flex-1">
          <h3 className={cx('font-sans text-base font-semibold leading-snug', done && 'text-fg-muted line-through')}>{title}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
            {dueLabel && <span className="tabular-nums text-fg-muted">{dueLabel}</span>}
            <StatusChip status={status} />
            {overdue && !done && <Badge tone="danger">En retard</Badge>}
            {blocked && !done && <Badge tone="danger">Bloquée</Badge>}
          </div>
        </div>
      </div>
      {details && (
        <details className="pl-14">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">Plus de détails</summary>
          <div className="pb-2 text-sm text-fg-muted">{details}</div>
        </details>
      )}
    </article>
  );
}
