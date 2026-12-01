import React from 'react';
import { useTranslation } from '@/i18n';
import { SearchHistoryEntry } from '@/types';
import { formatRelativeTime } from '@/utils/relative-time';
import { isMockProvenance } from '@/data/mock';
import { scoreBadgeClass } from './score-badge';

interface HistoryRowProps {
  entry: SearchHistoryEntry;
  // PR12 variante: in HistoryPanel la riga NON è un link (c'è il pulsante "Apri in single") → selectable=false
  onSelect?: (entry: SearchHistoryEntry) => void;
  selectable?: boolean;
  actions?: React.ReactNode; // bottoni a destra (refresh/delete in modale, apri in single/compare nel pannello)
  // PR12 variante: in modale "compare" le voci già aggiunte sono disabilitate e marchiate
  disabled?: boolean;
  disabledLabel?: string;
  // In History (elenco alfabetico per nome società) nome in testa e ticker sotto;
  // nella modale picker resta ticker in testa (default false)
  nameFirst?: boolean;
}

// Riga di una voce di storico: nome/ticker + badge score se analizzata, "quanto tempo fa" (PR11)
export const HistoryRow: React.FC<HistoryRowProps> = ({
  entry,
  onSelect,
  selectable = true,
  actions,
  disabled = false,
  disabledLabel,
  nameFirst = false,
}) => {
  const { t, locale } = useTranslation();
  const clickable = selectable && !disabled && Boolean(onSelect);
  // nameFirst: la riga primaria è il nome società (elenco alfabetico), il ticker va sotto
  const primary = nameFirst ? entry.companyName : entry.symbol;
  const secondary = nameFirst ? entry.symbol : entry.companyName;

  return (
    <div
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-disabled={disabled || undefined}
      onClick={
        clickable
          ? () => onSelect?.(entry)
          : undefined
      }
      onKeyDown={
        clickable
          ? (e) => {
              // PR15 a11y (2.1.1): role=button risponde a Enter e Space
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect?.(entry);
              }
            }
          : undefined
      }
      className={`flex flex-wrap items-center gap-3 p-3 rounded-lg border border-transparent ${
        !clickable
          ? disabled
            ? 'opacity-60 cursor-default'
            : 'cursor-default'
          : 'cursor-pointer hover:bg-gray-50 hover:border-gray-200 dark:hover:bg-gray-800/60 dark:hover:border-gray-700'
      }`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-gray-900 dark:text-gray-100 truncate">{primary}</span>
          {/* PR14: badge "dati demo" sulle voci seedate dai dataset mock */}
          {isMockProvenance(entry.provenance) && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-brand-teal/15 text-primary-700 dark:bg-brand-teal/25 dark:text-brand-teal">
              {t('mock.badge')}
            </span>
          )}
          {entry.analysis && (
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${scoreBadgeClass(entry.analysis.score.overallScore)}`}
              title={t('history.score', { score: entry.analysis.score.overallScore })}
            >
              {t('history.score', { score: entry.analysis.score.overallScore })}
            </span>
          )}
        </div>
        <div className="text-sm text-gray-600 dark:text-gray-400 truncate">{secondary}</div>
        <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          {t('history.lastViewed', { time: formatRelativeTime(entry.lastViewedAt, locale) })}
          {' · '}
          {t('history.fetchedAt', { date: new Date(entry.fetchedAt).toLocaleDateString(locale) })}
        </div>
      </div>
      {disabled && disabledLabel && (
        <span className="shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400">
          {disabledLabel}
        </span>
      )}
      {actions && (
        <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
          {actions}
        </div>
      )}
    </div>
  );
};
