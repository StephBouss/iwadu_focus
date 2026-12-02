import { cx } from '../../lib/cx';

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx('glass-flat animate-shimmer rounded-[20px]', className)} />;
}
