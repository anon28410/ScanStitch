import { useEffect, useId, useRef } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleClose() {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const result = dialog.returnValue;
    dialog.returnValue = '';
    if (result === 'confirm') {
      onConfirm();
    }
    onClose();
  }

  function handleBackdropClick(e: React.MouseEvent<HTMLDialogElement>) {
    if (e.target === dialogRef.current) {
      dialogRef.current.close('cancel');
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClose={handleClose}
      onClick={handleBackdropClick}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[min(22rem,calc(100vw-2rem))] max-w-none border border-white/15 bg-[#06060a] p-0 text-zinc-100"
    >
      <div className="p-6">
        <h2
          id={titleId}
          className="font-mono text-xs font-semibold tracking-[0.16em] text-white uppercase"
        >
          {title}
        </h2>
        <p id={descId} className="mt-2.5 text-xs leading-relaxed text-zinc-400">
          {description}
        </p>
      </div>

      <form
        method="dialog"
        className="grid grid-cols-2 divide-x divide-white/12 border-t border-white/12 font-mono text-[11px] tracking-[0.14em] uppercase"
      >
        <button
          type="submit"
          value="cancel"
          autoFocus
          className="py-3 text-zinc-300 transition hover:bg-white/[0.04] hover:text-white"
        >
          {cancelLabel}
        </button>
        <button
          type="submit"
          value="confirm"
          className="py-3 text-red-400 transition hover:bg-red-500/10"
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
