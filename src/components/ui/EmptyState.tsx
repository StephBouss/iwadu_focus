import type { ReactNode } from 'react';
import { GlassCard } from './GlassCard';

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <GlassCard className="flex flex-col items-center gap-3 py-10 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-sm text-fg-muted">{message}</p>
      {action}
    </GlassCard>
  );
}
