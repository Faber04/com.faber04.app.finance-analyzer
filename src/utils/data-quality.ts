import { CompanyFinancials, FieldProvenance, SearchHistoryEntry } from '@/types';

/**
 * Data quality (PR13): verifica dei dati in arrivo.
 * Obiettivo: i campi necessari all'analisi quantitativa che mancano devono essere
 * rilevati e trattati come N/A (mai come 0 fittizio), non taciuti né usati nei calcoli.
 */

// Campi necessari all'analisi quantitativa (ratio + criteri derivati Graham/NCAV/DCF)
export const ANALYSIS_REQUIRED_FIELDS = [
  'revenue',
  'netIncome',
  'totalAssets',
  'totalLiabilities',
  'shareholdersEquity',
  'longTermDebt',
  'currentAssets',
  'currentLiabilities',
  'eps',
  'bookValuePerShare',
  'currentPrice',
  'sharesOutstanding',
  'reportDate',
] as const;

export type AnalysisRequiredField = (typeof ANALYSIS_REQUIRED_FIELDS)[number];

// Campi opzionali ma usati da ratio/criteri: non bloccano l'analisi (vanno in N/A),
// ma li segnaliamo come warning separato (optionalMissing) invece di tacerli
export const ANALYSIS_OPTIONAL_FIELDS = [
  'dividendPerShare',
  'dcf',
  'roic',
  'inventory',
  'marketCap',
] as const;

// Campi dove 0 quasi certamente significa "dato assente" quando arriva da API/derived
// (es. longTermDebt = 0 è legittimo: debito zero; reportDate è una stringa)
const ZERO_SUSPECT_FIELDS: ReadonlySet<string> = new Set([
  'revenue',
  'netIncome',
  'totalAssets',
  'totalLiabilities',
  'shareholdersEquity',
  'currentAssets',
  'currentLiabilities',
  'eps',
  'bookValuePerShare',
  'currentPrice',
  'sharesOutstanding',
  'dcf', // DCF = 0 è insensato: zero-sospetto
  'roic', // ROIC = 0 da API è quasi sempre un dato mancante travestito
]);

// Label i18n (chiavi form.* esistenti) per i campi required e opzionali, usata negli elenchi UI
export const ANALYSIS_FIELD_LABEL_KEY: Record<string, string> = {
  revenue: 'form.revenue',
  netIncome: 'form.netIncome',
  totalAssets: 'form.totalAssets',
  totalLiabilities: 'form.totalLiabilities',
  shareholdersEquity: 'form.equity',
  longTermDebt: 'form.longTermDebt',
  currentAssets: 'form.currentAssets',
  currentLiabilities: 'form.currentLiabilities',
  eps: 'form.eps',
  bookValuePerShare: 'form.bvps',
  currentPrice: 'form.currentPrice',
  sharesOutstanding: 'form.shares',
  reportDate: 'form.reportDate',
  dividendPerShare: 'form.dps',
  dcf: 'form.dcf',
  roic: 'form.roic',
  inventory: 'form.inventory',
  marketCap: 'form.marketCap',
};

export interface DataQualityReport {
  missing: string[]; // campi required hard-missing (provenance 'missing' o valore invalido)
  zeroSuspect: string[]; // campi required a 0 con provenance api/derived: probabilmente mancanti
  missingCount: number;
  optionalMissing: string[]; // campi opzionali mancanti: ratio/criteri relativi vanno in N/A
}

const isInvalidValue = (v: unknown): boolean =>
  v === undefined || v === null || v === '' || (typeof v === 'number' && !isFinite(v));

/** Hard missing: provenance dice 'missing' oppure il valore è invalido (undefined/null/''/NaN) */
export const isFieldMissing = (
  field: string,
  value: unknown,
  provenance?: FieldProvenance | null
): boolean => {
  if (provenance?.[field] === 'missing') return true;
  return isInvalidValue(value);
};

/** Zero sospetto: 0 su un campo dove 0 quasi certamente è un dato assente, solo se arriva da api/derived (mai se manual o mock — PR14: nei dati demo lo 0 è un valore reale, es. dividendo assente) */
export const isZeroSuspect = (
  field: string,
  value: unknown,
  provenance?: FieldProvenance | null
): boolean => {
  const src = provenance?.[field];
  return (
    typeof value === 'number' &&
    value === 0 &&
    (src === 'api' || src === 'derived') &&
    ZERO_SUSPECT_FIELDS.has(field)
  );
};

/** Un campo è "non disponibile" per i calcoli se hard-missing oppure zero sospetto */
export const isFieldUnavailable = (
  field: string,
  value: unknown,
  provenance?: FieldProvenance | null
): boolean => isFieldMissing(field, value, provenance) || isZeroSuspect(field, value, provenance);

/**
 * Getter provenance-aware per i calcoli: torna null sui campi non disponibili,
 * così ratio e criteri ottengono N/A invece di 0 fittizi.
 * Senza provenance il comportamento resta quello storico (0 resta 0).
 */
export const unavailableAwareNumber = (
  data: Partial<CompanyFinancials>,
  provenance?: FieldProvenance | null
): ((field: keyof CompanyFinancials) => number | null) => {
  return (field: keyof CompanyFinancials): number | null => {
    const raw = data[field];
    if (isFieldUnavailable(field, raw, provenance)) return null;
    return typeof raw === 'number' && isFinite(raw) ? raw : null;
  };
};

/** Riepilogo dei dati mancanti/ sospetti fra i campi necessari all'analisi quantitative */
export function assessDataQuality(
  financials: Partial<CompanyFinancials>,
  provenance?: FieldProvenance | null
): DataQualityReport {
  const missing: string[] = [];
  const zeroSuspect: string[] = [];

  for (const field of ANALYSIS_REQUIRED_FIELDS) {
    const value = financials[field];
    if (isFieldMissing(field, value, provenance)) {
      missing.push(field);
    } else if (isZeroSuspect(field, value, provenance)) {
      zeroSuspect.push(field);
    }
  }

  // Campi opzionali (dcf, dividendo/azione, inventario, marketCap): se mancanti i
  // criteri/ratio relativi vanno in N/A — warning separato, non contano in missingCount
  const optionalMissing: string[] = [];
  for (const field of ANALYSIS_OPTIONAL_FIELDS) {
    const value = financials[field];
    if (isFieldMissing(field, value, provenance) || isZeroSuspect(field, value, provenance)) {
      optionalMissing.push(field);
    }
  }

  return { missing, zeroSuspect, missingCount: missing.length, optionalMissing };
}

/**
 * Sufficienza di una voce di storico per il riuso SENZA nuove chiamate API (PR12 variante screener):
 * i campi required dell'analisi non devono essere né hard-missing né zero-sospetti.
 * I campi optional mancanti non bloccano (i ratio/criteri relativi vanno in N/A).
 */
export function isHistoryEntrySufficient(
  entry: Pick<SearchHistoryEntry, 'financials' | 'provenance'>
): boolean {
  const report = assessDataQuality(entry.financials, entry.provenance ?? undefined);
  return report.missingCount === 0 && report.zeroSuspect.length === 0;
}
