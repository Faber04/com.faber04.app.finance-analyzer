import { CompanyFinancials, FieldProvenance, HistoricalMetrics } from '@/types';
import aapl from './AAPL.json';
import googl from './GOOGL.json';
import meta from './META.json';
import nvda from './NVDA.json';

/**
 * Dati mock predefiniti (PR14): dataset reali scaricati preventivamente
 * (vedi scripts/fetch-mock-data.mjs) e committati come JSON statici, così l'app
 * ha SEMPRE dei dati disponibili per questi simboli — anche offline, senza API
 * key o con quota FMP esaurita. Sono serviti come fallback quando la chiamata
 * FMP fallisce e come seed iniziale dello storico ricerche.
 */
export interface MockCompanyData {
  symbol: string;
  fetchedAt: string; // ISO — data dello scarico dei dati
  source?: string;
  financials: CompanyFinancials;
  provenance: FieldProvenance; // tutti i campi presenti sono 'mock'
  history: HistoricalMetrics[];
}

export const MOCK_SYMBOLS: readonly string[] = ['AAPL', 'GOOGL', 'META', 'NVDA'];

const MOCK_DATA: Record<string, MockCompanyData> = {
  AAPL: aapl as unknown as MockCompanyData,
  GOOGL: googl as unknown as MockCompanyData,
  META: meta as unknown as MockCompanyData,
  NVDA: nvda as unknown as MockCompanyData,
};

/** Lookup mock per simbolo (case-insensitive); undefined se non è un simbolo mock */
export const getMockData = (symbol: string): MockCompanyData | undefined =>
  MOCK_DATA[symbol.trim().toUpperCase()];

/** true se la provenance contiene almeno un campo 'mock' (dati demo in uso) */
export const isMockProvenance = (p?: FieldProvenance | null): boolean =>
  !!p && Object.values(p).some((v) => v === 'mock');
