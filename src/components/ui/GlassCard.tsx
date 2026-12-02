import type { HTMLAttributes } from 'react';
import { cx } from '../../lib/cx';

export type GlassCardVariant = 'panel' | 'tile';

const VARIANT_CLASSES: Record<GlassCardVariant, string> = {
  panel: 'glass p-5',
  tile: 'glass-tile p-5',
};

type GlassCardProps = HTMLAttributes<HTMLDivElement> & { variant?: GlassCardVariant };

export function GlassCard({ variant = 'tile', className, ...rest }: GlassCardProps) {
  return <div className={cx(VARIANT_CLASSES[variant], className)} {...rest} />;
}
