import { useId } from 'react';
import { sparklineAreaPath, sparklineCoords } from '../../lib/charts';

type SparklineProps = { values: number[]; label: string; width?: number; height?: number };

export function Sparkline({ values, label, width = 160, height = 40 }: SparklineProps) {
  const gradientId = `spark-${useId().replace(/:/g, '')}`;
  const coords = sparklineCoords(values, width, height, 4);
  const points = coords.map((p) => `${p.x},${p.y}`).join(' ');
  const area = sparklineAreaPath(coords, height);
  const last = coords.at(-1);
  const text = `${label} : ${values.join(', ')}`;

  return (
    <figure className="flex flex-col gap-2">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={text}>
        <title>{text}</title>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--color-success)', stopOpacity: 0.35 }} />
            <stop offset="1" style={{ stopColor: 'var(--color-success)', stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        {area && <path className="animate-fade" d={area} fill={`url(#${gradientId})`} />}
        <polyline className="animate-fade" points={points} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        {last && <circle cx={last.x} cy={last.y} r={3.5} fill="var(--color-success)" />}
      </svg>
      <figcaption className="text-sm text-fg-muted">{label}</figcaption>
    </figure>
  );
}
