import { donutSegments, type QuadrantCounts } from '../../lib/charts';
import { QUADRANT_LABELS } from '../../lib/labels';
import { QUADRANTS, type Quadrant } from '../../lib/types';

const SEGMENT_STYLES: Record<Quadrant, { stroke: string; opacity: number }> = {
  do: { stroke: 'var(--color-attention)', opacity: 1 },
  plan: { stroke: 'var(--color-attention)', opacity: 0.45 },
  delegate: { stroke: 'currentColor', opacity: 0.85 },
  later: { stroke: 'currentColor', opacity: 0.25 },
};

type QuadrantDonutProps = { counts: QuadrantCounts; label: string; size?: number };

export function QuadrantDonut({ counts, label, size = 96 }: QuadrantDonutProps) {
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  const segments = donutSegments(counts, circumference);
  const total = QUADRANTS.reduce((sum, q) => sum + counts[q], 0);
  const text = `${label} : ${QUADRANTS.map((q) => `${QUADRANT_LABELS[q]} ${counts[q]}`).join(', ')}`;

  return (
    <figure className="flex flex-col items-center gap-3">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={text}>
        <title>{text}</title>
        <circle cx={center} cy={center} r={radius} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={stroke} />
        {segments.map((segment) => (
          <circle
            key={segment.quadrant}
            className="animate-fade"
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={SEGMENT_STYLES[segment.quadrant].stroke}
            strokeOpacity={SEGMENT_STYLES[segment.quadrant].opacity}
            strokeWidth={stroke}
            strokeDasharray={`${segment.length} ${circumference - segment.length}`}
            strokeDashoffset={-segment.offset}
            transform={`rotate(-90 ${center} ${center})`}
          />
        ))}
        <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="fill-current text-base font-semibold tabular-nums">
          {total}
        </text>
      </svg>
      <figcaption className="sr-only">{label}</figcaption>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm" aria-hidden="true">
        {QUADRANTS.map((q) => (
          <li key={q} className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: SEGMENT_STYLES[q].stroke, opacity: SEGMENT_STYLES[q].opacity }} />
            <span>{QUADRANT_LABELS[q]}</span>
            <span className="font-semibold tabular-nums">{counts[q]}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
