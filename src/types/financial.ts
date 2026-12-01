// Tipi del dominio "analisi fondamentale" (ex prima parte di types/index.ts)

export interface ICompanyFinancials {
  symbol: string;
  companyName: string;
  sector?: string;
  industry?: string;

  // Dati di bilancio (in milioni, come da UI)
  revenue: number;
  netIncome: number;
  totalAssets: number;
  totalLiabilities: number;
  shareholdersEquity: number;
  longTermDebt: number;
  currentAssets: number;
  currentLiabilities: number;
  inventory?: number; // in milioni; se mancante il quickRatio è N/A

  // Dati per azione
  eps: number; // Earnings Per Share
  bookValuePerShare: number;
  dividendPerShare?: number;

  // Dati di mercato
  currentPrice: number;
  sharesOutstanding: number; // in milioni
  marketCap?: number; // in milioni; se presente il P/S si calcula da qui, non dalle azioni
  dcf?: number; // DCF per azione (FMP profile.dcf)
  roic?: number; // ROIC % (da key-metrics FMP o derivato NOPAT / capitale investito)
  currency?: string; // valuta del titolo (es. 'USD')

  // Date
  reportDate: string;
}

// Ratios calcolati: null-safe, mai zeri fittizi (null = dato mancante/non calcolabile)
export interface IFinancialRatios {
  // Valutazione
  pe: number | null; // Price to Earnings (null se EPS <= 0)
  pb: number | null; // Price to Book (null se BVPS mancante)
  ps: number | null; // Price to Sales (da marketCap, non da sharesOutstanding)

  // Profittabilità
  roe: number | null; // Return on Equity %
  roic: number | null; // Return on Invested Capital % — NOPAT / (debito + equity − cassa); non gonfiato dalla leva
  roa: number | null; // Return on Assets %
  netProfitMargin: number | null;

  // Solidità finanziaria
  debtToEquity: number | null; // null se equity <= 0: un dato mancante non deve mai passare il test
  currentRatio: number | null;
  quickRatio: number | null; // usa l'inventario reale, non una stima

  // Dividendi
  dividendYield?: number | null;
  payoutRatio?: number | null;
}

// Metriche storiche per anno (trend multi-anno, popolato da FMP con limit=10)
export interface IHistoricalMetrics {
  date: string; // ISO date dell'anno fiscale
  eps: number | null;
  roe: number | null; // ROE % dell'anno
  revenue: number | null; // in milioni
  netIncome: number | null; // in milioni
  dividendPerShare: number | null;
  bookValuePerShare: number | null;
}

// Trend calcolato dallo storico
export interface IHistoricalTrend {
  years: number;
  epsCagr: number | null; // CAGR EPS % primo -> ultimo anno
  roeByYear: { year: string; roe: number }[];
  roeConsistent10y: boolean | null; // true se ROE >= 10% in ognuno degli ultimi 10 anni; null se anni < 10
}

export type CriterionStatus = 'pass' | 'fail' | 'na';

export interface IScoreCriterion {
  name: string;
  status: CriterionStatus;
  value: string;
  benchmark: string;
  weight: number;
}

// Config di un criterio di valutazione editabile dall'utente (PR7):
// threshold null = derivato dai dati (Graham Number, NCAV, DCF), non editabile
export type CriterionDirection = 'gt' | 'ge' | 'lt' | 'le';

export interface ICriterionConfig {
  id: string;
  nameKey: string; // chiave i18n per il nome (criteria.*)
  weight: number;
  threshold: number | null;
  direction: CriterionDirection;
  unit?: '%' | 'currency';
  editable: boolean;
}

// Analisi Graham/Buffett (Value Score v2)
export interface IValueInvestingScore {
  symbol: string;
  companyName: string;
  overallScore: number; // 0-100, N/A esclusi dal totale
  criteria: IScoreCriterion[];
  recommendation: 'strong-buy' | 'buy' | 'hold' | 'avoid';
  notes: string[];
}

// Provenance di ogni campo: api = preso dall'API, derived = calcolato/fallback, missing = assente, manual = inserito a mano, mock = dataset demo pre-scaricato (PR14)
export type ProvenanceSource = 'api' | 'derived' | 'missing' | 'manual' | 'mock';
export type FieldProvenance = Record<string, ProvenanceSource>;

// Risultato dell'auto-fill FMP: dati + provenance + storico 10y
export interface ICompanyFinancialsResult {
  financials: Partial<ICompanyFinancials>;
  provenance: FieldProvenance;
  history: IHistoricalMetrics[];
}

// Bozza editabile di Analyze (PR10): vive nello store così i campi non si perdono uscendo dalla pagina
export interface IAnalyzeDraft {
  financials: ICompanyFinancials;
  history?: IHistoricalMetrics[];
  provenance?: FieldProvenance | null;
}

// Riga della tabella comparativa dello screener (ex ScreenerComparisonTable.tsx)
export interface IScreenerResult {
  financials: ICompanyFinancials;
  ratios: IFinancialRatios;
  score: IValueInvestingScore;
}

// Report della verifica qualità dei dati in arrivo (ex utils/data-quality.ts)
export interface IDataQualityReport {
  missing: string[]; // campi required hard-missing (provenance 'missing' o valore invalido)
  zeroSuspect: string[]; // campi required a 0 con provenance api/derived: probabilmente mancanti
  missingCount: number;
  optionalMissing: string[]; // campi opzionali mancanti: ratio/criteri relativi vanno in N/A
}

// Dataset mock pre-scaricato (ex data/mock/index.ts)
export interface IMockCompanyData {
  symbol: string;
  fetchedAt: string; // ISO — data dello scarico dei dati
  source?: string;
  financials: ICompanyFinancials;
  provenance: FieldProvenance; // tutti i campi presenti sono 'mock'
  history: IHistoricalMetrics[];
}
