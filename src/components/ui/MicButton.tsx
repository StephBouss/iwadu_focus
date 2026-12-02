import { cx } from '../../lib/cx';
import { IconMic } from './icons';

type MicButtonProps = {
  onClick: () => void;
  /** Interrupteur d'enregistrement (aria-pressed) ou bouton qui ouvre une fenêtre. */
  mode?: 'toggle' | 'dialog';
  recording?: boolean;
  className?: string;
};

export function MicButton({ onClick, mode = 'toggle', recording = false, className }: MicButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Dicter une tâche"
      aria-pressed={mode === 'toggle' ? recording : undefined}
      aria-haspopup={mode === 'dialog' ? 'dialog' : undefined}
      className={cx(
        'relative grid size-16 place-items-center rounded-full bg-success-strong text-white shadow-[0_8px_24px_color-mix(in_srgb,var(--color-ink)_20%,transparent)]',
        className,
      )}
    >
      {recording && <span aria-hidden="true" className="animate-wave absolute inset-0 rounded-full bg-success opacity-0" />}
      <IconMic className="relative size-7" />
    </button>
  );
}
