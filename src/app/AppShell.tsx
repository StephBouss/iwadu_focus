import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { AppBackground } from '../components/ui/AppBackground';
import { Button } from '../components/ui/Button';
import { GlassBar } from '../components/ui/GlassBar';
import { GlassSheet } from '../components/ui/GlassSheet';
import { IconMic } from '../components/ui/icons';
import { Logo } from '../components/ui/Logo';
import { MicButton } from '../components/ui/MicButton';
import { useSignOut } from '../features/auth/use-sign-out';
import { cx } from '../lib/cx';
import { NAV_ITEMS } from './nav';

export function AppShell() {
  const location = useLocation();
  const [micOpen, setMicOpen] = useState(false);
  const { signOut, pending, error } = useSignOut();

  return (
    <>
      <AppBackground />

      <aside className="glass fixed inset-y-4 left-4 z-30 hidden w-60 flex-col gap-2 p-4 lg:flex">
        <Logo className="mb-6 px-3" />
        <nav aria-label="Menu principal" className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => cx('flex min-h-11 items-center gap-3 rounded-2xl px-3', isActive && 'nav-pill font-semibold')}
            >
              <Icon className="size-5" />
              {label}
            </NavLink>
          ))}
        </nav>
        <Button variant="secondary" className="mt-auto" onClick={signOut} disabled={pending}>
          {pending ? 'Déconnexion…' : 'Se déconnecter'}
        </Button>
        {error && (
          <p role="alert" className="rounded-2xl bg-danger px-3 py-2 text-sm text-white">
            {error}
          </p>
        )}
        <Button variant="secondary" onClick={() => setMicOpen(true)}>
          <IconMic className="size-5" />
          Dicter une tâche
        </Button>
      </aside>

      <main className="mx-auto min-h-dvh max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+8rem)] pt-[calc(env(safe-area-inset-top)+1.5rem)] lg:ml-68 lg:max-w-none lg:py-4 lg:pl-0 lg:pr-4">
        <div className="app-content">
          <div key={location.pathname} className="animate-fade">
            <Outlet />
          </div>
        </div>
      </main>

      <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+2.75rem)] left-1/2 z-40 -translate-x-1/2 lg:hidden">
        <MicButton mode="dialog" onClick={() => setMicOpen(true)} />
      </div>

      <GlassBar label="Navigation principale" className="lg:hidden">
        <ul className="grid grid-cols-[1fr_1fr_4.25rem_1fr_1fr] [&>li:nth-child(3)]:col-start-4">
          {NAV_ITEMS.map(({ to, label, Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cx('flex min-h-14 flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-2xl text-[0.6875rem] tracking-tight', isActive && 'nav-pill font-semibold')
                }
              >
                <Icon className="size-6" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </GlassBar>

      <GlassSheet open={micOpen} onClose={() => setMicOpen(false)} title="Dictée vocale">
        <p>La dictée d'une tâche arrive à l'étape 2.</p>
      </GlassSheet>
    </>
  );
}
