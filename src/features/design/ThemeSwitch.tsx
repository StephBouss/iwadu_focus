import { useEffect, useState } from 'react';
import { cx } from '../../lib/cx';

type ThemeChoice = 'system' | 'light' | 'dark';

const CHOICES: Array<{ value: ThemeChoice; label: string }> = [
  { value: 'system', label: 'Système' },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
];

export function ThemeSwitch() {
  const [choice, setChoice] = useState<ThemeChoice>('system');

  useEffect(() => {
    const root = document.documentElement;
    if (choice === 'system') delete root.dataset.theme;
    else root.dataset.theme = choice;
    return () => {
      delete root.dataset.theme;
    };
  }, [choice]);

  return (
    <div role="group" aria-label="Thème" className="glass-tile inline-flex gap-1 self-start rounded-2xl p-1">
      {CHOICES.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={choice === value}
          onClick={() => setChoice(value)}
          className={cx('min-h-11 rounded-xl px-4 text-sm font-semibold', choice === value && 'nav-pill')}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
