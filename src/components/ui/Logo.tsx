import { cx } from '../../lib/cx';

export function Logo({ className }: { className?: string }) {
  return <span className={cx('font-display text-xl font-semibold tracking-tight text-fg', className)}>Iwadu Focus</span>;
}
