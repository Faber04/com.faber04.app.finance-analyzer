import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useModalFocus } from '@/hooks/useModalFocus';
import { useTranslation } from '@/i18n';

type ModalSize = 'md' | 'lg' | 'xl' | '2xl';

const SIZE_CLASS: Record<ModalSize, string> = {
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
};

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** corpo centrale: scorre dentro il pannello, header e footer restano ancorati */
  children: React.ReactNode;
  /** pulsanti ancorati in basso alla modale */
  footer?: React.ReactNode;
  size?: ModalSize;
  /** classe z dell'overlay (default z-50; la conferma eliminazione usa z-[60] per stare sopra) */
  overlayZClass?: string;
  role?: 'dialog' | 'alertdialog';
  ariaLabel?: string;
  bodyClassName?: string;
}

// Unico pannello modale dell'app: niente un pannello per ogni modale/comportamento.
// Struttura fissa: overlay fixed via portal su document.body (mai dentro antenati con
// transform/filter, vedi ERROR-010) + pannello flex-col con max-h — titolo ancorato in
// alto (header shrink-0), pulsanti ancorati in basso (footer shrink-0), body centrale
// che scorre (overflow-y-auto). Così su mobile il titolo e i pulsanti restano sempre
// visibili e il contenuto non fa uscire i campi dal pannello.
export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = '2xl',
  overlayZClass = 'z-50',
  role = 'dialog',
  ariaLabel,
  bodyClassName = '',
}) => {
  const { t } = useTranslation();
  // a11y: focus dentro la modale, Escape chiude, trap Tab, restore focus
  const dialogRef = useModalFocus<HTMLDivElement>(open, onClose);

  if (!open) return null;

  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      className={`fixed inset-0 ${overlayZClass} flex items-center justify-center p-4 bg-black bg-opacity-50 overflow-y-auto`}
      role={role}
      aria-modal="true"
      aria-label={ariaLabel ?? title}
    >
      <div
        className={`relative w-full ${SIZE_CLASS[size]} my-8 flex max-h-[80vh] flex-col overflow-hidden rounded-lg bg-white shadow-xl dark:bg-gray-900 dark:border dark:border-gray-800`}
      >
        {/* Header ancorato in alto */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-100 dark:border-gray-800 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label={t('common.close')}
            type="button"
            className="shrink-0 rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body scrollabile: min-h-0 + flex-1 perché il pannello rispetti max-h e scrolli dentro */}
        <div className={`min-h-0 flex-1 overflow-y-auto px-5 py-4 ${bodyClassName}`}>{children}</div>

        {/* Footer ancorato in basso con i pulsanti */}
        {footer && (
          <div className="flex shrink-0 items-center justify-end gap-3 border-t border-gray-100 dark:border-gray-800 px-5 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
