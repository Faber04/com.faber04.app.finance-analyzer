import React from 'react';
import { Card } from '@/components/common';
import { useTranslation } from '@/i18n';
import { CriterionConfig, CriterionDirection } from '@/types';

const DIRECTION_SYMBOL: Record<CriterionDirection, string> = { gt: '>', ge: '≥', lt: '<', le: '≤' };

interface CriteriaPanelProps {
  value: CriterionConfig[]; // fissi: DEFAULT_CRITERIA (Graham/Buffett), solo lettura
}

// Pannello dei criteri di valutazione: SOLO LETTURA, criteri Graham/Buffett fissi (PR7 rev.2)
export const CriteriaPanel: React.FC<CriteriaPanelProps> = ({ value }) => {
  const { t } = useTranslation();

  return (
    <Card title={t('analyze.criteriaPanelTitle')} subtitle={t('analyze.criteriaPanelSubtitle')}>
      <div className="overflow-x-auto no-scrollbar">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700 dark:border-gray-700">
              <th scope="col" className="py-1.5 pr-4 font-medium w-2/5">{t('analyze.colField')}</th>
              <th scope="col" className="py-1.5 pr-4 font-medium w-2/5">{t('analyze.colBenchmark')}</th>
              <th scope="col" className="py-1.5 pr-4 font-medium w-1/5">{t('analyze.colWeight')}</th>
            </tr>
          </thead>
          <tbody>
            {value.map((c) => (
              <tr key={c.id} className="border-b border-gray-100 dark:border-gray-800">
                {/* testo a capo dentro la colonna (mai nowrap): Campo non sfora su Soglia */}
                <td className="py-1.5 pr-4 text-gray-700 dark:text-gray-300 break-words align-top">{t(c.nameKey)}</td>
                <td className="py-1.5 pr-4 text-gray-600 dark:text-gray-400 break-words">
                  {c.threshold !== null
                    ? `${DIRECTION_SYMBOL[c.direction]} ${c.threshold}${c.unit === '%' ? '%' : ''}`
                    : c.id === 'graham'
                      ? 'prezzo < √(22.5·EPS·BVPS)'
                      : c.id === 'ncav'
                        ? 'prezzo < ⅔·NCAV/share'
                        : 'prezzo < 70% DCF'}
                </td>
                <td className="py-1.5 pr-4 text-gray-600 dark:text-gray-400 break-words">{c.weight}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
