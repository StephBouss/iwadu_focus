import { QUADRANTS, type Quadrant } from './types';

export function ringOffset(done: number, planned: number, circumference: number): number {
  if (planned <= 0) return circumference;
  const ratio = Math.min(Math.max(done / planned, 0), 1);
  return circumference * (1 - ratio);
}

export type TimeBarLevel = 'ok' | 'warning' | 'over';

export function timeBarLevel(estimated: number, available: number): TimeBarLevel {
  if (available <= 0) return estimated > 0 ? 'over' : 'ok';
  const ratio = estimated / available;
  if (ratio > 1) return 'over';
  if (ratio > 0.85) return 'warning';
  return 'ok';
}

export function barRatio(estimated: number, available: number): number {
  if (available <= 0) return estimated > 0 ? 1 : 0;
  return Math.min(Math.max(estimated / available, 0), 1);
}

export type QuadrantCounts = Record<Quadrant, number>;
export type DonutSegment = { quadrant: Quadrant; length: number; offset: number };

export function donutSegments(counts: QuadrantCounts, circumference: number): DonutSegment[] {
  const total = QUADRANTS.reduce((sum, q) => sum + counts[q], 0);
  if (total <= 0) return [];
  const segments: DonutSegment[] = [];
  let offset = 0;
  for (const quadrant of QUADRANTS) {
    const count = counts[quadrant];
    if (count <= 0) continue;
    const length = (circumference * count) / total;
    segments.push({ quadrant, length, offset });
    offset += length;
  }
  return segments;
}

export function sparklineCoords(values: number[], width: number, height: number, pad = 2): Array<{ x: number; y: number }> {
  if (values.length === 0) return [];
  const max = Math.max(...values) || 1;
  const innerW = width - 2 * pad;
  const innerH = height - 2 * pad;
  return values.map((value, index) => ({
    x: values.length === 1 ? width / 2 : pad + (index * innerW) / (values.length - 1),
    y: pad + innerH * (1 - value / max),
  }));
}

export function sparklineAreaPath(coords: Array<{ x: number; y: number }>, height: number): string {
  const first = coords[0];
  const last = coords.at(-1);
  if (coords.length < 2 || !first || !last) return '';
  const line = coords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  return `${line} L${last.x},${height} L${first.x},${height} Z`;
}
