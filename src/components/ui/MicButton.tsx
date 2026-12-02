import { cx } from '../../lib/cx';
import { IconMic } from './icons';

export function MicButton({ recording = false, onClick, className }: { recording?: boolean; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={recording}
      aria-label={recording ? 'Arrêter la dictée' : 'Dicter une tâche'}
      className={cx(
        'relative z-40 grid size-16 place-items-center rounded-full bg-success-strong text-white shadow-[0_8px_24px_color-mix(in_srgb,var(--color-ink)_20%,transparent)]',
        className,
      )}
    >
      {recording && <span aria-hidden="true" className="animate-wave absolute inset-0 rounded-full bg-success" />}
      <IconMic className="relative size-7" />
    </button>
  );
}
