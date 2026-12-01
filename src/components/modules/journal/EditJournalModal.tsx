import React from 'react';
import { createPortal } from 'react-dom';
import { JournalEntry } from '@/types';
import { JournalEntryForm } from './JournalEntryForm';
import { useModalFocus } from '@/hooks/useModalFocus';
import { useTranslation } from '@/i18n';

interface EditJournalModalProps {
  isOpen: boolean;
  entry: JournalEntry | null;
  onClose: () => void;
  onSubmit: (id: string, updates: Partial<JournalEntry>) => void;
}

export const EditJournalModal: React.FC<EditJournalModalProps> = ({
  isOpen,
  entry,
  onClose,
  onSubmit,
}) => {
  const { t } = useTranslation();
  // PR14 a11y: focus dentro la modale, Escape chiude, trap Tab, restore focus
  const dialogRef = useModalFocus<HTMLDivElement>(isOpen, onClose);

  if (!isOpen || !entry) return null;

  const handleSubmit = (data: Omit<JournalEntry, 'id'>) => {
    onSubmit(entry.id, data);
    onClose();
  };

  // Bug recurrente (voir ERROR_LOG): modale fixed dentro un antenato con transform/filter →
  // si comporta da absolute. Sempre montare via portal su document.body.
  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t('journal.editModal')}
    >
      {/* max-h-[80vh]: la modale occupa al massimo l'80% dell'altezza della viewport;
          il contenuto eccedente scorre dentro il pannello (overflow-y-auto) */}
      <div className="relative w-full max-w-2xl bg-white dark:bg-gray-900 dark:border dark:border-gray-800 rounded-lg shadow-xl my-8 max-h-[80vh] overflow-y-auto">
         <JournalEntryForm
            initialData={entry}
            onSubmit={handleSubmit}
            onCancel={onClose}
          />
      </div>
    </div>,
    document.body
  );
};
