import type { HTMLAttributes } from 'react';
import { cx } from '../../lib/cx';

export function GlassCard({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('glass p-5', className)} {...rest} />;
}
