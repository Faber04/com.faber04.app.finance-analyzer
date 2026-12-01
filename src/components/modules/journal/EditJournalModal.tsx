import React from 'react';
import { Check, X } from 'lucide-react';
import { Button, Modal } from '@/components/common';
import { JournalEntry } from '@/types';
import { JournalEntryForm } from './JournalEntryForm';
import { useTranslation } from '@/i18n';

interface EditJournalModalProps {
  isOpen: boolean;
  entry: JournalEntry | null;
  onClose: () => void;
  onSubmit: (id: string, updates: Partial<JournalEntry>) => void;
}

const FORM_ID = 'journal-edit-form';

export const EditJournalModal: React.FC<EditJournalModalProps> = ({
  isOpen,
  entry,
  onClose,
  onSubmit,
}) => {
  const { t } = useTranslation();

  if (!isOpen || !entry) return null;

  const handleSubmit = (data: Omit<JournalEntry, 'id'>) => {
    onSubmit(entry.id, data);
    onClose();
  };

  // Modal comune (unico pannello modale): titolo ancorato in alto, pulsanti ancorati
  // in basso nel footer, form nel body centrale scrollabile — su mobile il campo Data
  // resta dentro il pannello. Il submit del footer agisce sul form via form={FORM_ID}.
  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={t('journal.editModal')}
      subtitle={`${entry.symbol} — ${entry.companyName}`}
      size="2xl"
      footer={
        <>
          <Button
            variant="secondary"
            type="button"
            onClick={onClose}
            icon={<X className="w-4 h-4" />}
            iconOnlyOnMobile
          >
            {t('journal.cancel')}
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            variant="primary"
            icon={<Check className="w-4 h-4" />}
            iconOnlyOnMobile
            aria-label={t('journal.saveEdit')}
          >
            {t('journal.saveEdit')}
          </Button>
        </>
      }
    >
      <JournalEntryForm
        embedded
        formId={FORM_ID}
        initialData={entry}
        onSubmit={handleSubmit}
        onCancel={onClose}
      />
    </Modal>
  );
};
