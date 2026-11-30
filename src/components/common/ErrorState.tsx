import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from './Button';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  onClose?: () => void; // alert chiudibile con pulsante X
  closeLabel?: string; // aria-label del pulsante di chiusura
  action?: React.ReactNode; // CTA aggiuntiva opzionale
  compact?: boolean; // variante inline compatta (sotto un form/hero)
}

// Error state con retry opzionale (PR5): stati distinti per tipo di errore via messaggio tradotto
export const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  message,
  onRetry,
  retryLabel,
  onClose,
  closeLabel,
  action,
  compact = false,
}) => {
  const closeButton = onClose ? (
    <button
      type="button"
      onClick={onClose}
      aria-label={closeLabel ?? 'Close'}
      className="absolute right-2 top-2 p-1 rounded-md text-danger-500 hover:bg-danger-50 dark:text-danger-400 dark:hover:bg-danger-500/10 transition-colors"
    >
      <X className="w-4 h-4" />
    </button>
  ) : null;

  if (compact) {
    return (
      <div className="relative rounded-lg border border-danger-200 dark:border-danger-700/60 bg-red-50 dark:bg-danger-500/10 p-3 flex items-start gap-2 text-sm text-danger-700 dark:text-danger-400" role="alert">
        {closeButton}
        <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
        <div className="flex-1">
          {title && <p className="font-semibold">{title}</p>}
          <p>{message}</p>
          {(onRetry || action) && (
            <div className="mt-2 flex items-center gap-2">
              {onRetry && (
                <Button variant="secondary" size="sm" onClick={onRetry} type="button">
                  {retryLabel}
                </Button>
              )}
              {action}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative glass p-6 transition-colors duration-200" role="alert">
      {closeButton}
      <div className="text-center py-8">
        <div className="w-14 h-14 bg-danger-50 dark:bg-danger-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertTriangle size={28} className="text-danger-500 dark:text-danger-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-2">{title}</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 max-w-md mx-auto">{message}</p>
        {(onRetry || action) && (
          <div className="mt-5 flex items-center justify-center gap-3">
            {onRetry && <Button onClick={onRetry} type="button">{retryLabel}</Button>}
            {action}
          </div>
        )}
      </div>
    </div>
  );
};
