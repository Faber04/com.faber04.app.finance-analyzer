import React, { useState } from 'react';
import { Card, Button } from '@/components/common';
import { useTranslation } from '@/i18n';
import { Plus, X, Search, Loader2, History } from 'lucide-react';
import { HistoryModal } from '@/components/modules/analyze';

interface ScreenerInputProps {
  onScreenerRun: (symbols: string[]) => void;
  isLoading: boolean;
  // PR11: simboli pre-compilati (es. "Apri in compare" dallo storico); il parent usa `key` per remountare
  initialSymbols?: string[];
}

export const ScreenerInput: React.FC<ScreenerInputProps> = ({
  onScreenerRun,
  isLoading,
  initialSymbols,
}) => {
  const { t } = useTranslation();
  const [symbols, setSymbols] = useState<string[]>(() => (initialSymbols ?? []).slice(0, 6));
  const [currentInput, setCurrentInput] = useState('');
  // PR12 variante: modale storico in modalità "compare" per aggiungere simboli già cercati
  const [historyOpen, setHistoryOpen] = useState(false);

  const addSymbol = () => {
    const value = currentInput.trim().toUpperCase();
    if (!value) return;
    if (!symbols.includes(value) && symbols.length < 6) {
      setSymbols([...symbols, value]);
    }
    setCurrentInput('');
  };

  // PR12 variante: pick dalla modale storico — aggiunge il simbolo (max 6, no duplicati), resta in modale
  const addFromHistory = (symbol: string) => {
    const value = symbol.trim().toUpperCase();
    if (!value) return;
    if (!symbols.includes(value) && symbols.length < 6) {
      setSymbols([...symbols, value]);
    }
  };

  const removeSymbol = (symbol: string) => {
    setSymbols(symbols.filter((s) => s !== symbol));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addSymbol();
    }
  };

  const handleSubmit = () => {
    if (symbols.length === 0) return;
    onScreenerRun(symbols);
  };

  return (
    <Card
      title={t('screener.title')}
      subtitle={t('screener.subtitle')}
    >
      <div className="flex flex-col gap-4">
        {/* PR12 mobile: stack verticale sotto sm */}
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={currentInput}
            onChange={(e) => setCurrentInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('screener.placeholder')}
            aria-label={t('screener.placeholder')}
            className="w-full sm:flex-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            disabled={symbols.length >= 6}
          />
          <Button
            variant="secondary"
            onClick={addSymbol}
            disabled={symbols.length >= 6}
            type="button"
            icon={<Plus className="w-4 h-4" />}
            iconOnlyOnMobile
          >
            {t('screener.add')}
          </Button>
          {/* PR12 variante: "+Add da history" accanto a "+Add" */}
          <Button
            variant="secondary"
            onClick={() => setHistoryOpen(true)}
            disabled={symbols.length >= 6}
            type="button"
            icon={<History className="w-4 h-4" />}
            iconOnlyOnMobile
          >
            {t('screener.addFromHistory')}
          </Button>
        </div>

        {symbols.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {symbols.map((symbol) => (
              <span
                key={symbol}
                className="inline-flex items-center gap-1 bg-primary-100 dark:bg-primary-900/50 text-primary-800 dark:text-primary-300 px-3 py-1 rounded-full text-sm font-semibold"
              >
                {symbol}
                <button
                  onClick={() => removeSymbol(symbol)}
                  className="text-primary-600 dark:text-primary-400 hover:text-primary-800"
                  aria-label={t('screener.remove', { symbol })}
                  type="button"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-3">
          <Button
            onClick={handleSubmit}
            disabled={symbols.length === 0 || isLoading}
            type="button"
            icon={isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            iconOnlyOnMobile
            aria-label={isLoading ? t('screener.running') : t('screener.run')}
          >
            {isLoading ? t('screener.running') : t('screener.run')}
          </Button>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {t('screener.count', { count: symbols.length })}
          </span>
        </div>
      </div>

      {/* PR12 variante: modale storico in modalità compare — pick = aggiungi simbolo, resta aperta */}
      {historyOpen && (
        <HistoryModal
          mode="compare"
          onClose={() => setHistoryOpen(false)}
          onSelect={() => setHistoryOpen(false)}
          onPickSymbol={addFromHistory}
          pickedSymbols={symbols}
        />
      )}
    </Card>
  );
};
