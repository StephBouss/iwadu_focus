function channel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function parseHex(hex: string): [number, number, number] {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!match || !match[1]) throw new Error(`Couleur invalide : ${hex}`);
  const n = parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [high, low] = la > lb ? [la, lb] : [lb, la];
  return (high + 0.05) / (low + 0.05);
}

// Couleur obtenue en posant `over` (opacité `alpha`, de 0 à 1) sur `base`.
export function mix(base: string, over: string, alpha: number): string {
  const [br, bg, bb] = parseHex(base);
  const [or, og, ob] = parseHex(over);
  const blend = (x: number, y: number) => Math.round(x * (1 - alpha) + y * alpha).toString(16).padStart(2, '0');
  return `#${blend(br, or)}${blend(bg, og)}${blend(bb, ob)}`.toUpperCase();
}
