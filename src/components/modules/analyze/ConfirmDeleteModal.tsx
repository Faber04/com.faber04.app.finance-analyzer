import React from 'react';
import { createPortal } from 'react-dom';
import { Trash2, X } from 'lucide-react';
import { Button } from '@/components/common';
import { useTranslation } from '@/i18n';
import { useModalFocus } from '@/hooks/useModalFocus';
import { SearchHistoryEntry } from '@/types';

interface ConfirmDeleteModalProps {
  entry: SearchHistoryEntry;
  onCancel: () => void;
  onConfirm: () => void;
}

// Modale custom di conferma eliminazione (PR11 variante: niente window.confirm).
// Montata via portal su document.body: così non resta dentro il pannello dell'elenco
// (un transform/filter su un antenato romperebbe il fixed) e z-[60] la mette sopra la modale storico (z-50).
export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({ entry, onCancel, onConfirm }) => {
  const { t } = useTranslation();
  // PR14 a11y: focus dentro la modale, Escape annulla, trap Tab, restore focus
  const dialogRef = useModalFocus<HTMLDivElement>(true, onCancel);

  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black bg-opacity-50"
      role="alertdialog"
      aria-modal="true"
      aria-label={t('history.deleteTitle')}
    >
      <div className="w-full max-w-md bg-white dark:bg-gray-900 dark:border dark:border-gray-800 rounded-lg shadow-xl p-6">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-danger-50 dark:bg-danger-500/15 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5 text-danger-600 dark:text-danger-400" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">{t('history.deleteTitle')}</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              {t('history.deleteText', { symbol: entry.symbol, company: entry.companyName })}
            </p>
          </div>
          <button
            onClick={onCancel}
            aria-label={t('history.close')}
            className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
            type="button"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} type="button" icon={<X className="w-4 h-4" />} iconOnlyOnMobile>
            {t('history.deleteCancel')}
          </Button>
          <Button variant="danger" onClick={onConfirm} type="button" icon={<Trash2 className="w-4 h-4" />} iconOnlyOnMobile>
            {t('history.deleteConfirm')}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};
