import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from './Button';

type GlassSheetProps = { open: boolean; onClose: () => void; title: string; children: ReactNode };

export function GlassSheet({ open, onClose, title, children }: GlassSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="glass glass-sheet animate-sheet-up"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex flex-col gap-4 p-6">
        <h2 id={titleId} className="text-xl font-semibold">
          {title}
        </h2>
        <div className="text-base">{children}</div>
        <Button variant="secondary" onClick={onClose} className="self-end">
          Fermer
        </Button>
      </div>
    </dialog>
  );
}
