import React, { useState } from 'react';
import { History, Layers, Search, Trash2 } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/common';
import { useAppStore } from '@/store';
import { useTranslation } from '@/i18n';
import { SearchHistoryEntry } from '@/types';
import { HistoryRow } from './HistoryRow';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface HistoryPanelProps {
  onOpenSingle: (entry: SearchHistoryEntry) => void;
  onOpenCompare: (entry: SearchHistoryEntry) => void;
}

// Tab "Storico" (PR11, item 4): elenco delle azioni cercate, con "Apri in single" / "Apri in compare" e cancella (come in modale)
export const HistoryPanel: React.FC<HistoryPanelProps> = ({ onOpenSingle, onOpenCompare }) => {
  const { t, locale } = useTranslation();
  const searchHistory = useAppStore((s) => s.searchHistory);
  const removeSearchHistory = useAppStore((s) => s.removeSearchHistory);
  // PR11 variante: la cancellazione passa per modale custom di conferma (niente window.confirm)
  const [pendingDelete, setPendingDelete] = useState<SearchHistoryEntry | null>(null);

  // Ordine alfabetico per società (nome), simbolo come tiebreaker; locale-aware
  const sorted = [...searchHistory].sort(
    (a, b) => a.companyName.localeCompare(b.companyName, locale) || a.symbol.localeCompare(b.symbol)
  );

  if (sorted.length === 0) {
    return <EmptyState icon={History} title={t('history.emptyTitle')} text={t('history.emptyText')} />;
  }

  return (
    <Card title={t('history.title')} subtitle={t('history.subtitle')}>
      <div className="space-y-1">
        {sorted.map((entry) => (
          <HistoryRow
            key={entry.symbol}
            entry={entry}
            // PR12 variante: la riga non apre nulla — restano i pulsanti dedicati "Apri in single"/"Apri in compare"
            selectable={false}
            // elenco alfabetico per nome società → nome in testa, ticker sotto
            nameFirst
            actions={
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onOpenSingle(entry)}
                  type="button"
                  icon={<Search className="w-3.5 h-3.5" />}
                  iconOnlyOnMobile
                >
                  {t('history.openSingle')}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onOpenCompare(entry)}
                  type="button"
                  icon={<Layers className="w-3.5 h-3.5" />}
                  iconOnlyOnMobile
                >
                  {t('history.openCompare')}
                </Button>
                {/* come nella modale: cancella la voce dallo storico (con modale di conferma) */}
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
        ))}
      </div>

      {/* modale custom di conferma eliminazione (niente window.confirm) */}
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
    </Card>
  );
};
