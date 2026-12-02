import type { HTMLAttributes } from 'react';
import { cx } from '../../lib/cx';

// Regroupe des cartes : panneau de verre sur téléphone, simple groupe sur ordinateur (le contenu est déjà un panneau).
export function Panel({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('glass-group', className)} {...rest} />;
}
