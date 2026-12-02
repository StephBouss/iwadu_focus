import { STATUS_LABELS } from '../../lib/labels';
import type { TaskStatus } from '../../lib/types';
import { cx } from '../../lib/cx';

const STATUS_CLASSES: Record<TaskStatus, string> = {
  todo: 'glass-tile text-fg',
  in_progress: 'border-2 border-fg text-fg',
  in_review: 'bg-attention text-ink',
  done: 'bg-success text-ink',
};

export function StatusChip({ status, onClick }: { status: TaskStatus; onClick?: () => void }) {
  const chip = (
    <span className={cx('inline-flex whitespace-nowrap min-h-6 items-center rounded-full px-2.5 text-sm font-semibold', STATUS_CLASSES[status])}>
      {STATUS_LABELS[status]}
    </span>
  );
  if (!onClick) return chip;
  return (
    <button type="button" onClick={onClick} className="inline-flex min-h-11 items-center" aria-label={`Statut : ${STATUS_LABELS[status]}. Changer le statut`}>
      {chip}
    </button>
  );
}
