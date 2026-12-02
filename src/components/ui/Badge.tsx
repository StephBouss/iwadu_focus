import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';

export type BadgeTone = 'attention' | 'danger' | 'success';

const TONE_CLASSES: Record<BadgeTone, string> = {
  attention: 'bg-attention text-ink',
  danger: 'bg-danger text-white',
  success: 'bg-success text-ink',
};

export function Badge({ tone, children, className }: { tone: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex min-h-6 items-center whitespace-nowrap rounded-full px-2.5 text-sm font-semibold', TONE_CLASSES[tone], className)}>
      {children}
    </span>
  );
}
