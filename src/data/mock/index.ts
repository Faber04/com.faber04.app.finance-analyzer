import type { FieldProvenance, IMockCompanyData } from '@/types';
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

export const MOCK_SYMBOLS: readonly string[] = ['AAPL', 'GOOGL', 'META', 'NVDA'];

const MOCK_DATA: Record<string, IMockCompanyData> = {
  AAPL: aapl as unknown as IMockCompanyData,
  GOOGL: googl as unknown as IMockCompanyData,
  META: meta as unknown as IMockCompanyData,
  NVDA: nvda as unknown as IMockCompanyData,
};

/** Lookup mock per simbolo (case-insensitive); undefined se non è un simbolo mock */
export const getMockData = (symbol: string): IMockCompanyData | undefined =>
  MOCK_DATA[symbol.trim().toUpperCase()];

/** true se la provenance contiene almeno un campo 'mock' (dati demo in uso) */
export const isMockProvenance = (p?: FieldProvenance | null): boolean =>
  !!p && Object.values(p).some((v) => v === 'mock');
