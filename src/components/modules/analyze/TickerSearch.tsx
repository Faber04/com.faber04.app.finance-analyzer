import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { Button, ErrorState, translateError } from '@/components/common';
import { getCompanyFinancials } from '@/services';
import { useAppStore } from '@/store';
import { useTranslation } from '@/i18n';
import { CompanyFinancials, FieldProvenance, HistoricalMetrics } from '@/types';
import { getMockData, isMockProvenance } from '@/data/mock';
import { toFullFinancials } from './toFullFinancials';

interface TickerSearchProps {
  // PR7: l'hero CARICA i dati nel pannello (bozza editabile), non analizza
  // PR10: fromCache=true quando i dati arrivano dallo storico locale (nessuna chiamata API)
  // PR14: fetchedAtOverride preserva la data dello scarico quando si usa un dato mock
  onDataLoaded: (data: CompanyFinancials, history: HistoricalMetrics[], provenance: FieldProvenance, fromCache?: boolean, fetchedAt?: string) => void;
  onSearchingChange?: (searching: boolean) => void;
}

// Hero della home Analyze: un ticker -> auto-fill FMP nel pannello dati (analisi on-demand)
export const TickerSearch: React.FC<TickerSearchProps> = ({ onDataLoaded, onSearchingChange }) => {
  const { t } = useTranslation();
  const [symbol, setSymbol] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<{ message: string } | null>(null);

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
        <input
          type="text"
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('analyze.heroPlaceholder')}
          aria-label={t('analyze.heroAria')}
          className="flex-1 rounded-lg border-0 px-4 py-3 text-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-white/60"
        />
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
