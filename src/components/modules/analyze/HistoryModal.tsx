import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { RefreshCw, Trash2, X } from 'lucide-react';
import { translateError } from '@/components/common';
import { useAppStore } from '@/store';
import { useTranslation } from '@/i18n';
import { SearchHistoryEntry } from '@/types';
import { getCompanyFinancials } from '@/services';
import { toFullFinancials } from './toFullFinancials';
import { calculateFinancialRatios, analyzeValueInvesting, DEFAULT_CRITERIA } from '@/utils/financial-calculations';
import { HistoryRow } from './HistoryRow';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { useModalFocus } from '@/hooks/useModalFocus';

interface HistoryModalProps {
  onClose: () => void;
  onSelect: (entry: SearchHistoryEntry) => void;
  // PR12 variante: mode "compare" = la modale si apre da Compare ("+Add da history"),
  // selezionare una voce la AGGIUNGE ai simboli (via onPickSymbol) e la modale resta aperta;
  // le voci già presenti in pickedSymbols sono disabilitate e marchiate "Aggiunto"
  mode?: 'single' | 'compare';
  onPickSymbol?: (symbol: string) => void;
  pickedSymbols?: string[];
}

// Modale "Inserisci da storico" (PR11, item 3): elenco voci con tempo relativo, refresh e cancella.
// In mode "single" selezionando una voce si chiude e si apre Single coi dati dello storico (onSelect).
// In mode "compare" selezionando una voce viene chiamata onPickSymbol e la modale resta aperta.
export const HistoryModal: React.FC<HistoryModalProps> = ({ onClose, onSelect, mode = 'single', onPickSymbol, pickedSymbols }) => {
  const { t } = useTranslation();
  const searchHistory = useAppStore((s) => s.searchHistory);
  const upsertSearchHistory = useAppStore((s) => s.upsertSearchHistory);
  const removeSearchHistory = useAppStore((s) => s.removeSearchHistory);
  const [refreshing, setRefreshing] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // PR11 variante: la cancellazione passa per modale custom di conferma (niente window.confirm)
  const [pendingDelete, setPendingDelete] = useState<SearchHistoryEntry | null>(null);
  // PR14 a11y: focus dentro la modale, Escape chiude, trap Tab, restore focus
  const dialogRef = useModalFocus<HTMLDivElement>(true, onClose);

  const sorted = [...searchHistory].sort((a, b) => b.lastViewedAt.localeCompare(a.lastViewedAt));

  const isCompare = mode === 'compare';

  const handleSelect = (entry: SearchHistoryEntry) => {
    if (isCompare) {
      onPickSymbol?.(entry.symbol);
      // resta aperta per aggiungere altri simboli
    } else {
      onSelect(entry);
    }
  };

  // Refresh: rifà il fetch FMP (bypassando la cache), aggiorna la voce e ricalcola l'analisi, resta in modale
  const handleRefresh = async (symbol: string) => {
    setRefreshing(symbol);
    setErrorMsg(null);
    try {
      const result = await getCompanyFinancials(symbol);
      const financials = toFullFinancials(result.financials);
      const ratios = calculateFinancialRatios(financials, result.provenance);
      const score = analyzeValueInvesting(financials, ratios, result.history, DEFAULT_CRITERIA, result.provenance);
      const prev = useAppStore.getState().searchHistory.find((e) => e.symbol === symbol);
      const now = new Date().toISOString();
      upsertSearchHistory({
        symbol,
        companyName: financials.companyName,
        sector: financials.sector,
        searchedAt: prev?.searchedAt ?? now,
        lastViewedAt: now,
        fetchedAt: now,
        financials,
        history: result.history,
        provenance: result.provenance,
        analysis: { ratios, score, analyzedAt: now },
      });
    } catch (err) {
      setErrorMsg(translateError(t, err, symbol));
    } finally {
      setRefreshing(null);
    }
  };

  // Bug recurrente (voir ERROR_LOG): una modale con fixed dentro un antenato con transform/filter
  // si comporta da absolute e resta "dentro il componente" — montarla sempre via portal su document.body
  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t('history.title')}
    >
      <div className="relative w-full max-w-2xl bg-white dark:bg-gray-900 dark:border dark:border-gray-800 rounded-lg shadow-xl my-8">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">{t('history.title')}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {isCompare ? t('history.subtitleCompare') : t('history.subtitle')}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label={t('history.close')}
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 dark:text-gray-400"
            type="button"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 max-h-[60vh] overflow-y-auto space-y-1">
          {errorMsg && (
            <p className="mb-2 text-sm text-danger-600 dark:text-danger-400" role="alert">
              {t('history.refreshError', { message: errorMsg })}
            </p>
          )}
          {sorted.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">{t('history.emptyText')}</p>
          ) : (
            sorted.map((entry) => {
              const picked = isCompare && pickedSymbols?.includes(entry.symbol);
              return (
              <HistoryRow
                key={entry.symbol}
                entry={entry}
                onSelect={handleSelect}
                disabled={picked}
                disabledLabel={t('history.added')}
                actions={
                  <>
                    <button
                      onClick={() => handleRefresh(entry.symbol)}
                      disabled={refreshing !== null}
                      aria-label={`${t('history.refresh')} ${entry.symbol}`}
                      title={t('history.refresh')}
                      className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 dark:text-gray-400 disabled:opacity-50"
                      type="button"
                    >
                      <RefreshCw className={`w-4 h-4 ${refreshing === entry.symbol ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      onClick={() => setPendingDelete(entry)}
                      aria-label={`${t('history.delete')} ${entry.symbol}`}
                      title={t('history.delete')}
                      className="p-2 rounded-lg text-gray-500 hover:bg-danger-50 hover:text-danger-600 dark:hover:bg-danger-500/10 dark:text-gray-400 dark:hover:text-danger-400"
                      type="button"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                }
              />
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between p-4 border-t border-gray-100 dark:border-gray-800">
          <span className="text-xs text-gray-500 dark:text-gray-400">{t('history.count', { count: sorted.length })}</span>
          <span className="text-xs text-gray-400 dark:text-gray-500">
            {isCompare ? t('history.selectHintCompare') : t('history.selectHint')}
          </span>
        </div>
      </div>

      {/* modale custom di conferma eliminazione, sopra la modale storico (z-[60]) */}
      {pendingDelete && (
        <ConfirmDeleteModal
          entry={pendingDelete}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            removeSearchHistory(pendingDelete.symbol);
            setPendingDelete(null);
          }}
        />
      )}
    </div>,
    document.body
  );
};
