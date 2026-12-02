import { barRatio, timeBarLevel, type TimeBarLevel } from '../../lib/charts';
import { cx } from '../../lib/cx';
import { formatDuration } from '../../lib/format';
import { Badge } from '../ui/Badge';

const FILL_CLASSES: Record<TimeBarLevel, string> = {
  ok: 'bg-fg',
  warning: 'bg-attention',
  over: 'bg-danger',
};

type TimeBarProps = { estimatedMinutes: number; availableMinutes: number; label?: string };

export function TimeBar({ estimatedMinutes, availableMinutes, label = 'Temps estimé' }: TimeBarProps) {
  const level = timeBarLevel(estimatedMinutes, availableMinutes);
  const ratio = barRatio(estimatedMinutes, availableMinutes);
  const estimated = formatDuration(estimatedMinutes);
  const available = formatDuration(availableMinutes);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-fg-muted">{label}</span>
        <span className="font-semibold tabular-nums">
          {estimated} / {available}
        </span>
      </div>
      <div role="img" aria-label={`${label} : ${estimated} sur ${available} disponibles`} className="h-3 overflow-hidden rounded-full bg-fg/10">
        <div className={cx('animate-grow-x h-full w-full rounded-full', FILL_CLASSES[level])} style={{ transform: `scaleX(${ratio})` }} />
      </div>
      {level === 'over' && (
        <Badge tone="danger" className="self-start">
          Temps dépassé
        </Badge>
      )}
    </div>
  );
}
