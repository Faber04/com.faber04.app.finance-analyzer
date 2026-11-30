import React from 'react';
import { createPortal } from 'react-dom';
import { Trash2, X } from 'lucide-react';
import { Button } from './Button';
import { useModalFocus } from '@/hooks/useModalFocus';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

// Modale custom di conferma (niente window.confirm). Montata via portal su document.body:
// così non resta dentro il pannello dell'elenco (un transform/filter su un antenato
// romperebbe il fixed, vedi ERROR-010) e z-[60] la mette sopra le altre modali (z-50).
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}) => {
  // PR14 a11y: focus dentro la modale, Escape annulla, trap Tab, restore focus
  const dialogRef = useModalFocus<HTMLDivElement>(true, onCancel);

  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black bg-opacity-50"
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md bg-white dark:bg-gray-900 dark:border dark:border-gray-800 rounded-lg shadow-xl p-6">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-danger-50 dark:bg-danger-500/15 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5 text-danger-600 dark:text-danger-400" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">{title}</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{message}</p>
          </div>
          <button
            onClick={onCancel}
            aria-label={cancelLabel}
            className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
            type="button"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} type="button" icon={<X className="w-4 h-4" />} iconOnlyOnMobile>
            {cancelLabel}
          </Button>
          <Button variant="danger" onClick={onConfirm} type="button" icon={<Trash2 className="w-4 h-4" />} iconOnlyOnMobile>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};
