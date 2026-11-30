import React, { useState } from 'react';
import { Card } from '@/components/common';
import { CompanyFinancials, FinancialRatios, ValueInvestingScore } from '@/types';
import { useTranslation } from '@/i18n';
import { ArrowUpDown, Trophy } from 'lucide-react';

export interface ScreenerResult {
  financials: CompanyFinancials;
  ratios: FinancialRatios;
  score: ValueInvestingScore;
}

type SortKey = 'symbol' | 'overallScore' | 'pe' | 'pb' | 'roe' | 'debtToEquity';

const recommendationStyles: Record<ValueInvestingScore['recommendation'], string> = {
  'strong-buy': 'bg-success-50 dark:bg-success-500/20 text-success-700 dark:text-success-300',
  buy: 'bg-green-100 dark:bg-success-500/20 text-green-800 dark:text-success-300',
  hold: 'bg-yellow-100 dark:bg-brand-amber/20 text-yellow-800 dark:text-brand-amber',
  avoid: 'bg-danger-50 dark:bg-danger-500/20 text-danger-700 dark:text-danger-400',
};

const recommendationKeys: Record<ValueInvestingScore['recommendation'], string> = {
  'strong-buy': 'screener.recStrongBuy',
  buy: 'screener.recBuy',
  hold: 'screener.recHold',
  avoid: 'screener.recAvoid',
};

const safeValue = (val: number | null | undefined): string =>
  val === null || val === undefined || !isFinite(val) ? 'N/D' : val.toFixed(2);

const formatPrice = (val: number): string =>
  isFinite(val) ? `$${val.toFixed(2)}` : 'N/D';

interface ScreenerComparisonTableProps {
  results: ScreenerResult[];
}

export const ScreenerComparisonTable: React.FC<ScreenerComparisonTableProps> = ({
  results,
}) => {
  const { t } = useTranslation();
  const [sortKey, setSortKey] = useState<SortKey>('overallScore');
  const [sortAsc, setSortAsc] = useState(false);

  const sorted = [...results].sort((a, b) => {
    let cmp: number;
    switch (sortKey) {
      case 'symbol':
        cmp = a.financials.symbol.localeCompare(b.financials.symbol);
        break;
      case 'pe':
      case 'pb':
      case 'roe':
      case 'debtToEquity':
        cmp = (a.ratios[sortKey] ?? 0) - (b.ratios[sortKey] ?? 0);
        break;
      default:
        cmp = a.score.overallScore - b.score.overallScore;
    }
    return sortAsc ? cmp : -cmp;
  });

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(key === 'symbol');
    }
  };

  const bestScore = Math.max(...results.map((r) => r.score.overallScore));

  const columns: { key: SortKey; label: string; className?: string }[] = [
    { key: 'overallScore', label: t('screener.colScore') },
    { key: 'pe', label: t('screener.colPe') },
    { key: 'pb', label: t('screener.colPb') },
    { key: 'roe', label: t('screener.colRoe') },
    { key: 'debtToEquity', label: t('screener.colDe') },
  ];

  return (
    <Card
      title={t('screener.tableTitle')}
      subtitle={t('screener.tableSubtitle')}
    >
      <div className="overflow-x-auto no-scrollbar">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b-2 border-gray-200 dark:border-gray-700 text-left text-gray-600 dark:text-gray-400">
              <th scope="col" className="py-3 px-2 font-semibold">{t('screener.colCompany')}</th>
              <th scope="col" className="py-3 px-2 font-semibold">{t('screener.colPrice')}</th>
              {columns.map((col) => (
                <th scope="col" key={col.key} className="py-3 px-2 font-semibold">
                  <button
                    onClick={() => handleSort(col.key)}
                    className="flex items-center gap-1 hover:text-primary-700 transition-colors"
                    type="button"
                  >
                    {col.label}
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
              ))}
              <th scope="col" className="py-3 px-2 font-semibold">{t('screener.colRec')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.financials.symbol} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/60">
                <td className="py-3 px-2">
                  <div className="font-bold text-gray-900 dark:text-gray-100">{r.financials.symbol}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{r.financials.companyName}</div>
                </td>
                <td className="py-3 px-2 text-gray-700 dark:text-gray-300">{formatPrice(r.financials.currentPrice)}</td>
                <td className="py-3 px-2">
                  <span className="inline-flex items-center gap-1 font-bold text-gray-900 dark:text-gray-100">
                    {r.score.overallScore === bestScore && (
                      <Trophy className="w-4 h-4 text-yellow-500" />
                    )}
                    {r.score.overallScore}/100
                  </span>
                </td>
                <td className="py-3 px-2">{safeValue(r.ratios.pe)}</td>
                <td className="py-3 px-2">{safeValue(r.ratios.pb)}</td>
                <td className="py-3 px-2">{safeValue(r.ratios.roe)}</td>
                <td className="py-3 px-2">{safeValue(r.ratios.debtToEquity)}</td>
                <td className="py-3 px-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${recommendationStyles[r.score.recommendation]}`}
                  >
                    {t(recommendationKeys[r.score.recommendation])}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
