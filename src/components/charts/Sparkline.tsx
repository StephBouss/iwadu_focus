import { sparklineCoords } from '../../lib/charts';

type SparklineProps = { values: number[]; label: string; width?: number; height?: number };

export function Sparkline({ values, label, width = 160, height = 40 }: SparklineProps) {
  const coords = sparklineCoords(values, width, height, 4);
  const points = coords.map((p) => `${p.x},${p.y}`).join(' ');
  const last = coords.at(-1);
  const text = `${label} : ${values.join(', ')}`;

  return (
    <figure className="flex flex-col gap-2">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={text}>
        <title>{text}</title>
        <polyline className="animate-fade" points={points} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        {last && <circle cx={last.x} cy={last.y} r={3.5} fill="var(--color-success)" />}
      </svg>
      <figcaption className="text-sm text-fg-muted">{label}</figcaption>
    </figure>
  );
}
