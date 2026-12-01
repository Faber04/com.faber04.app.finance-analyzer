import React, { useMemo } from 'react';
import { Card } from '@/components/common';
import { useTranslation } from '@/i18n';
import { CompanyFinancials, FieldProvenance } from '@/types';
import { assessDataQuality, ANALYSIS_FIELD_LABEL_KEY } from '@/utils/data-quality';
import { isMockProvenance } from '@/data/mock';
import { AlertTriangle } from 'lucide-react';

// Campi del pannello dati, raggruppati per sezione (PR7: tabella editabile inline)
const FIELD_GROUPS: {
  sectionKey: string;
  fields: { name: keyof CompanyFinancials; labelKey: string; type: 'number' | 'text' | 'date' }[];
}[] = [
  {
    sectionKey: 'analyze.secCompany',
    fields: [
      { name: 'symbol', labelKey: 'form.symbol', type: 'text' },
      { name: 'companyName', labelKey: 'form.companyName', type: 'text' },
      { name: 'sector', labelKey: 'form.sector', type: 'text' },
      { name: 'reportDate', labelKey: 'form.reportDate', type: 'date' },
      { name: 'currency', labelKey: 'form.currency', type: 'text' },
    ],
  },
  {
    sectionKey: 'analyze.secIncome',
    fields: [
      { name: 'revenue', labelKey: 'form.revenue', type: 'number' },
      { name: 'netIncome', labelKey: 'form.netIncome', type: 'number' },
      { name: 'roic', labelKey: 'form.roic', type: 'number' },
    ],
  },
  {
    sectionKey: 'analyze.secBalance',
    fields: [
      { name: 'totalAssets', labelKey: 'form.totalAssets', type: 'number' },
      { name: 'totalLiabilities', labelKey: 'form.totalLiabilities', type: 'number' },
      { name: 'shareholdersEquity', labelKey: 'form.equity', type: 'number' },
      { name: 'longTermDebt', labelKey: 'form.longTermDebt', type: 'number' },
      { name: 'currentAssets', labelKey: 'form.currentAssets', type: 'number' },
      { name: 'currentLiabilities', labelKey: 'form.currentLiabilities', type: 'number' },
      { name: 'inventory', labelKey: 'form.inventory', type: 'number' },
    ],
  },
  {
    sectionKey: 'analyze.secPerShare',
    fields: [
      { name: 'eps', labelKey: 'form.eps', type: 'number' },
      { name: 'bookValuePerShare', labelKey: 'form.bvps', type: 'number' },
      { name: 'dividendPerShare', labelKey: 'form.dps', type: 'number' },
    ],
  },
  {
    sectionKey: 'analyze.secMarket',
    fields: [
      { name: 'currentPrice', labelKey: 'form.currentPrice', type: 'number' },
      { name: 'sharesOutstanding', labelKey: 'form.shares', type: 'number' },
      { name: 'marketCap', labelKey: 'form.marketCap', type: 'number' },
      { name: 'dcf', labelKey: 'form.dcf', type: 'number' },
    ],
  },
];

interface FinancialsPanelProps {
  value: CompanyFinancials;
  onChange: (patch: Partial<CompanyFinancials>) => void;
  // PR13: se presente, i campi mancanti vengono evidenziati e riepilogati in testa
  provenance?: FieldProvenance | null;
}

// Pannello unico dei dati fondamentali: tabella compatta, editabile inline (PR7)
export const FinancialsPanel: React.FC<FinancialsPanelProps> = ({ value, onChange, provenance }) => {
  const { t } = useTranslation();

  // PR13: qualità dei dati in arrivo (campi necessari mancanti / zero sospetti)
  const quality = useMemo(() => assessDataQuality(value, provenance), [value, provenance]);
  const missingSet = useMemo(() => new Set(quality.missing), [quality]);
  const zeroSuspectSet = useMemo(() => new Set(quality.zeroSuspect), [quality]);
  const optionalSet = useMemo(() => new Set(quality.optionalMissing), [quality]);
  const fieldLabels = (fields: string[]) =>
    fields.map((f) => t(ANALYSIS_FIELD_LABEL_KEY[f] ?? f)).join(', ');

  const handleChange = (name: keyof CompanyFinancials, raw: string, type: 'number' | 'text' | 'date') => {
    if (type === 'number') {
      const parsed = parseFloat(raw);
      onChange({ [name]: raw === '' || isNaN(parsed) ? 0 : parsed } as Partial<CompanyFinancials>);
    } else {
      onChange({ [name]: raw } as Partial<CompanyFinancials>);
    }
  };

  return (
    <Card title={t('analyze.dataPanelTitle')} subtitle={t('analyze.dataPanelSubtitle')}>
      <div className="space-y-5">
        {/* PR14: badge "dati demo" quando il pannello mostra un dataset mock pre-scaricato */}
        {isMockProvenance(provenance) && (
          <span className="inline-flex w-fit items-center rounded-full bg-brand-teal/15 px-2.5 py-1 text-xs font-semibold text-primary-700 dark:bg-brand-teal/25 dark:text-brand-teal">
            {t('mock.badge')}
          </span>
        )}
        {/* PR13: riepilogo dati mancanti/sospetti (visibile solo con provenance, es. dati FMP) */}
        {(quality.missingCount > 0 || quality.zeroSuspect.length > 0) && (
          <div
            className="rounded-lg border border-brand-amber/60 bg-brand-amber/10 px-4 py-3 text-sm dark:bg-brand-amber/20"
            role="alert"
          >
            {quality.missingCount > 0 && (
              <p className="flex items-start gap-2 font-semibold text-yellow-800 dark:text-brand-amber">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {t('dataQuality.summary', { count: quality.missingCount, fields: fieldLabels(quality.missing) })}
              </p>
            )}
            {quality.zeroSuspect.length > 0 && (
              <p className="mt-1 text-yellow-700 dark:text-brand-amber/80">
                {t('dataQuality.zeroSuspect', { fields: fieldLabels(quality.zeroSuspect) })}
              </p>
            )}
            {quality.optionalMissing.length > 0 && (
              <p className="mt-1 text-gray-600 dark:text-gray-400">
                {t('dataQuality.optionalSummary', { fields: fieldLabels(quality.optionalMissing) })}
              </p>
            )}
          </div>
        )}
        {FIELD_GROUPS.map((group) => (
          <div key={group.sectionKey}>
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">{t(group.sectionKey)}</h4>
            {/* tabella w-full table-fixed: resta sempre dentro il Card, niente scroll
                orizzontale (su mobile l'input date non esce più dal container) */}
            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full table-fixed text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700 dark:border-gray-700">
                    <th scope="col" className="py-1.5 pr-4 font-medium w-2/5">{t('analyze.colField')}</th>
                    <th scope="col" className="py-1.5 pr-4 font-medium w-3/5">{t('analyze.colValue')}</th>
                  </tr>
                </thead>
                <tbody>
                  {group.fields.map((field) => {
                    // PR13: evidenzia i campi necessari mancanti (o con 0 sospetto)
                    const isMissing = missingSet.has(field.name);
                    const isZeroSuspect = zeroSuspectSet.has(field.name);
                    const isOptionalMissing = !isMissing && !isZeroSuspect && optionalSet.has(field.name);
                    return (
                      <tr
                        key={field.name}
                        className={`border-b border-gray-100 dark:border-gray-800 ${
                          isMissing ? 'bg-brand-amber/10 dark:bg-brand-amber/10' : ''
                        }`}
                      >
                        {/* label a capo (wrap) dentro la colonna: mai nowrap, altrimenti il testo
                            sfora la cella e finisce sotto il campo input */}
                        <td className="py-1.5 pr-4 text-gray-700 dark:text-gray-300 break-words align-top">
                          {t(field.labelKey)}
                          {/* BACKLOG Step 2: badge sotto il parametro SOLO su mobile (block <sm, inline ≥sm)
                              → si guadagna spazio orizzontale per la colonna input (es. Report Date rientra nella viewport) */}
                          {isMissing && (
                            <span className="mt-1 block w-fit rounded bg-brand-amber/40 px-1.5 py-0.5 text-xs font-semibold text-yellow-900 sm:ml-2 sm:mt-0 sm:inline sm:w-auto dark:bg-brand-amber/60 dark:text-brand-navy">
                              {t('dataQuality.missingBadge')}
                            </span>
                          )}
                          {!isMissing && isZeroSuspect && (
                            <span className="mt-1 block w-fit rounded bg-yellow-100 px-1.5 py-0.5 text-xs text-yellow-800 sm:ml-2 sm:mt-0 sm:inline sm:w-auto dark:bg-yellow-500/20 dark:text-brand-amber">
                              {t('dataQuality.zeroBadge')}
                            </span>
                          )}
                          {isOptionalMissing && (
                            <span className="mt-1 block w-fit rounded bg-gray-200 px-1.5 py-0.5 text-xs text-gray-600 sm:ml-2 sm:mt-0 sm:inline sm:w-auto dark:bg-gray-700 dark:text-gray-300">
                              {t('dataQuality.optionalBadge')}
                            </span>
                          )}
                        </td>
                        {/* cella valore con min-w-0: l'input (anche type=date, es. Data Report)
                            non può allargare la colonna né uscire dal contenitore */}
                        <td className="py-1.5 pr-4 min-w-0">
                          <input
                            type={field.type}
                            aria-label={t(field.labelKey)}
                            step={field.type === 'number' ? '0.01' : undefined}
                            value={(value[field.name] as string | number | undefined) ?? ''}
                            onChange={(e) => handleChange(field.name, e.target.value, field.type)}
                            className={`w-full min-w-0 max-w-full px-2 py-1 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                              isMissing
                                ? 'border-brand-amber bg-brand-amber/5 dark:border-brand-amber/70'
                                : 'border-gray-500 dark:border-gray-500'
                            }`}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
