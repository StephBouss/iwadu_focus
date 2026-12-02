import type { CSSProperties } from 'react';
import { ringOffset } from '../../lib/charts';

type ProgressRingProps = { done: number; planned: number; label: string; size?: number };

export function ProgressRing({ done, planned, label, size = 96 }: ProgressRingProps) {
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = ringOffset(done, planned, circumference);
  const full = planned > 0 && done >= planned;
  const text = `${label} : ${done} sur ${planned}`;
  const center = size / 2;

  return (
    <figure className="flex flex-col items-center gap-2">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={text}>
        <title>{text}</title>
        <circle cx={center} cy={center} r={radius} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={stroke} />
        <circle
          className="animate-ring"
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={full ? 'var(--color-success)' : 'currentColor'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${center} ${center})`}
          style={{ '--ring-from': `${circumference}` } as CSSProperties}
        />
        <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="fill-current text-base font-semibold tabular-nums">
          {done}/{planned}
        </text>
      </svg>
      <figcaption className="text-sm text-fg-muted">{label}</figcaption>
    </figure>
  );
}
