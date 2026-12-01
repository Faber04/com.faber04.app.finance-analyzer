// Tipi dello storico ricerche (ex types/index.ts)
import type { ICompanyFinancials, IFinancialRatios, FieldProvenance, IHistoricalMetrics, IValueInvestingScore } from './financial';

// Voce dello storico ricerche (PR10): chiave univoca = symbol, non scade mai
export interface ISearchHistoryEntry {
  symbol: string;               // uppercase, chiave univoca
  companyName: string;
  sector?: string;
  searchedAt: string;           // ISO — prima ricerca del ticket
  lastViewedAt: string;         // ISO — ultimo caricamento in Analyze (aggiornato a ogni apertura)
  fetchedAt: string;            // ISO — ultimo refresh dati da FMP
  financials: ICompanyFinancials;
  history?: IHistoricalMetrics[];
  provenance?: FieldProvenance;
  analysis?: {                  // presente solo se l'analisi è stata fatta
    ratios: IFinancialRatios;
    score: IValueInvestingScore;
    analyzedAt: string;         // ISO
  } | null;
}
