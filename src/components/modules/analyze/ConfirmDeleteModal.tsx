import type { IConfirmDeleteModalProps } from '@/types';
import React from 'react';
import { ConfirmDialog } from '@/components/common';
import { useTranslation } from '@/i18n';


// Vari pedaale ConfirmDialog per lo storico ricerche (PR11): niente window.confirm.
// La modale vera (portal su document.body, z-[60], focus trap) vive in common/ConfirmDialog.
export const ConfirmDeleteModal: React.FC<IConfirmDeleteModalProps> = ({ entry, onCancel, onConfirm }) => {
  const { t } = useTranslation();

  return (
    <ConfirmDialog
      title={t('history.deleteTitle')}
      message={t('history.deleteText', { symbol: entry.symbol, company: entry.companyName })}
      confirmLabel={t('history.deleteConfirm')}
      cancelLabel={t('history.deleteCancel')}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
};
