import type { ITickerSearchProps } from '@/types';
import React, { useRef, useState } from 'react';
import { Download, Loader2, X } from 'lucide-react';
import { Button, ErrorState, translateError } from '@/components/common';
import { getCompanyFinancials } from '@/services';
import { useAppStore } from '@/store';
import { useTranslation } from '@/i18n';
import { getMockData, isMockProvenance } from '@/data/mock';
import { toFullFinancials } from './toFullFinancials';


// Hero della home Analyze: un ticker -> auto-fill FMP nel pannello dati (analisi on-demand)
export const TickerSearch: React.FC<ITickerSearchProps> = ({ onDataLoaded, onSearchingChange }) => {
  const { t } = useTranslation();
  const [symbol, setSymbol] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<{ message: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // X dentro il campo per pulire il contenuto e rifocalizzare l'input
  const handleClear = () => {
    setSymbol('');
    inputRef.current?.focus();
  };

  const handleSearch = async () => {
    const clean = symbol.trim().toUpperCase();
    if (!clean || isLoading) return;

    // PR10: cache — se il ticket è già in storico, carica da locale SENZA chiamata API
    // (la voce non scade; l'unico modo per aggiornarla è il refresh dallo storico, PR11).
    // PR14: una voce mock in cache NON blocca la chiamata API — si prova prima il dato
    // fresco; il mock resta il fallback se la chiamata fallisce.
    const cached = useAppStore.getState().searchHistory.find((e) => e.symbol === clean);
    if (cached && !isMockProvenance(cached.provenance)) {
      useAppStore.getState().touchSearchHistory(clean); // aggiorna solo lastViewedAt
      onDataLoaded(cached.financials, cached.history ?? [], cached.provenance ?? {}, true);
      return;
    }

    setIsLoading(true);
    onSearchingChange?.(true);
    setError(null);
    try {
      const result = await getCompanyFinancials(clean);
      onDataLoaded(toFullFinancials(result.financials), result.history, result.provenance, false);
    } catch (err) {
      // PR14: fallback mock — se il simbolo è nel set mock (AAPL, GOOGL, META, NVDA)
      // si servono i dati demo pre-scaricati invece dell'errore
      const mock = cached ?? getMockData(clean);
      if (mock) {
        onDataLoaded(mock.financials, mock.history ?? [], mock.provenance ?? {}, Boolean(cached), mock.fetchedAt);
      } else {
        setError({ message: translateError(t, err, clean) });
      }
    } finally {
      setIsLoading(false);
      onSearchingChange?.(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    }
  };

  return (
    <div className="bg-gradient-to-r from-brand-navy/85 via-primary-900/85 to-primary-700/85 backdrop-blur-xl border border-white/20 rounded-lg p-6 sm:p-8 text-white shadow-card">
      <h1 className="text-3xl font-bold mb-2">{t('analyze.heroTitle')}</h1>
      <p className="text-primary-100 mb-6">
        {t('analyze.loadHint')}
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('analyze.heroPlaceholder')}
            aria-label={t('analyze.heroAria')}
            className="w-full rounded-lg border-0 px-4 py-3 pr-10 text-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-white/60"
          />
          {symbol && (
            <button
              type="button"
              onClick={handleClear}
              aria-label={t('common.clear')}
              title={t('common.clear')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-200/70 dark:text-gray-500 dark:hover:text-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <Button
          onClick={handleSearch}
          disabled={!symbol.trim() || isLoading}
          size="lg"
          type="button"
          icon={isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
          iconOnlyOnMobile
          aria-label={isLoading ? t('analyze.heroSearching') : t('analyze.loadButton')}
          className="bg-brand-teal text-brand-navy hover:bg-primary-400 shrink-0"
        >
          {isLoading ? t('analyze.heroSearching') : t('analyze.loadButton')}
        </Button>
      </div>
      {error && (
        <div className="mt-4">
          <ErrorState
            compact
            title={t('errors.title')}
            message={error.message}
            onRetry={handleSearch}
            retryLabel={t('common.retry')}
            onClose={() => setError(null)}
            closeLabel={t('common.close')}
          />
        </div>
      )}
    </div>
  );
};
