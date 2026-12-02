import type { ReactNode } from 'react';
import { AppBackground } from '../../components/ui/AppBackground';
import { GlassCard } from '../../components/ui/GlassCard';
import { Logo } from '../../components/ui/Logo';

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <AppBackground />
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-5 py-10">
        <div className="text-center">
          <Logo />
        </div>
        <GlassCard variant="panel" className="flex flex-col gap-5">
          <h1 className="text-2xl font-semibold">{title}</h1>
          {children}
        </GlassCard>
      </main>
    </>
  );
}
