import React from 'react';
import { useTranslation } from '@/i18n';
import { SearchHistoryEntry } from '@/types';
import { formatRelativeTime } from '@/utils/relative-time';
import { scoreBadgeClass } from './score-badge';

interface HistoryRowProps {
  entry: SearchHistoryEntry;
  onSelect: (entry: SearchHistoryEntry) => void;
  actions?: React.ReactNode; // bottoni a destra (refresh/delete in modale, apri in single/compare nel pannello)
}

// Riga di una voce di storico: ticker + nome, badge score se analizzata, "quanto tempo fa" (PR11)
export const HistoryRow: React.FC<HistoryRowProps> = ({ entry, onSelect, actions }) => {
  const { t, locale } = useTranslation();

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(entry)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onSelect(entry);
      }}
      className="flex items-center gap-3 p-3 rounded-lg cursor-pointer border border-transparent hover:bg-gray-50 hover:border-gray-200 dark:hover:bg-gray-800/60 dark:hover:border-gray-700"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-gray-900 dark:text-gray-100">{entry.symbol}</span>
          {entry.analysis && (
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${scoreBadgeClass(entry.analysis.score.overallScore)}`}
              title={t('history.score', { score: entry.analysis.score.overallScore })}
            >
              {t('history.score', { score: entry.analysis.score.overallScore })}
            </span>
          )}
        </div>
        <div className="text-sm text-gray-600 dark:text-gray-400 truncate">{entry.companyName}</div>
        <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          {t('history.lastViewed', { time: formatRelativeTime(entry.lastViewedAt, locale) })}
          {' · '}
          {t('history.fetchedAt', { date: new Date(entry.fetchedAt).toLocaleDateString(locale) })}
        </div>
      </div>
      {actions && (
        <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
          {actions}
        </div>
      )}
    </div>
  );
};
