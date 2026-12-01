import React from 'react';
import { Trash2, X } from 'lucide-react';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

// Modale custom di conferma (niente window.confirm). Usa il Modal comune (unico pannello
// modale dell'app): titolo in alto, pulsanti ancorati in basso. overlayZClass z-[60] la
// mette sopra le altre modali (z-50) quando serve (es. conferma sopra la modale storico).
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal
      open
      onClose={onCancel}
      title={title}
      ariaLabel={title}
      role="alertdialog"
      size="md"
      overlayZClass="z-[60]"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} type="button" icon={<X className="w-4 h-4" />} iconOnlyOnMobile>
            {cancelLabel}
          </Button>
          <Button variant="danger" onClick={onConfirm} type="button" icon={<Trash2 className="w-4 h-4" />} iconOnlyOnMobile>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-danger-50 dark:bg-danger-500/15 flex items-center justify-center shrink-0">
          <Trash2 className="w-5 h-5 text-danger-600 dark:text-danger-400" />
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400">{message}</p>
      </div>
    </Modal>
  );
};
