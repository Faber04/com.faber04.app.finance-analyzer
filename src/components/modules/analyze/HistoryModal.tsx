import React, { useState } from 'react';
import { RefreshCw, Trash2, X } from 'lucide-react';
import { Button, Modal, translateError } from '@/components/common';
import { useAppStore } from '@/store';
import { useTranslation } from '@/i18n';
import { SearchHistoryEntry } from '@/types';
import { getCompanyFinancials } from '@/services';
import { toFullFinancials } from './toFullFinancials';
import { calculateFinancialRatios, analyzeValueInvesting, DEFAULT_CRITERIA } from '@/utils/financial-calculations';
import { HistoryRow } from './HistoryRow';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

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

  // Modal comune (unico pannello modale): titolo in alto, footer con conteggio + hint +
  // pulsante Chiudi ancorato in basso, elenco nel body scrollabile.
  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={t('history.title')}
        subtitle={isCompare ? t('history.subtitleCompare') : t('history.subtitle')}
        size="2xl"
        bodyClassName="space-y-1"
        footer={
          <>
            <span className="mr-auto text-xs text-gray-500 dark:text-gray-400">
              {t('history.count', { count: sorted.length })}
            </span>
            <span className="hidden sm:inline text-xs text-gray-400 dark:text-gray-500">
              {isCompare ? t('history.selectHintCompare') : t('history.selectHint')}
            </span>
            <Button
              variant="secondary"
              type="button"
              onClick={onClose}
              icon={<X className="w-4 h-4" />}
              iconOnlyOnMobile
            >
              {t('history.close')}
            </Button>
          </>
        }
      >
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
      </Modal>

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
    </>
  );
};
