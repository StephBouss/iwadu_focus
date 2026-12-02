import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';

export function GlassBar({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <nav
      aria-label={label}
      className={cx('glass fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-30 px-2 py-1.5', className)}
    >
      {children}
    </nav>
  );
}
