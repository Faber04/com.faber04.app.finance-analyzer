// Stato globale dell'app (Zustand) — ex types/index.ts (IAppState) + store.ts (IAppStore)
import type {
  IAnalyzeDraft,
  ICriterionConfig,
  FieldProvenance,
  ICompanyFinancials,
  IFinancialRatios,
  IHistoricalMetrics,
  IValueInvestingScore,
} from './financial';
import type { IPortfolio, IPortfolioPosition } from './portfolio';
import type { IJournalEntry } from './journal';
import type { ISearchHistoryEntry } from './history';

// Store state
export interface IAppState {
  // Analisi corrente
  currentAnalysis: ICompanyFinancials | null;
  currentRatios: IFinancialRatios | null;
  currentScore: IValueInvestingScore | null;
  currentProvenance: FieldProvenance | null;
  currentHistory: IHistoricalMetrics[] | null;

  // Storico ricerche (PR10, persistito) e bozza Analyze (PR10, session-only)
  searchHistory: ISearchHistoryEntry[];
  analyzeDraft: IAnalyzeDraft | null;
  // PR14: simboli mock (AAPL, GOOGL, META, NVDA) eliminati dall'utente — il seed all'avvio non li reinserisce
  deletedMockSymbols: string[];
  // PR15: id delle voci demo di IPortfolio/Journal eliminate dall'utente — il seed non le reinserisce
  deletedDemoIds: string[];

  // IPortfolio
  portfolio: IPortfolio;

  // Journal
  journalEntries: IJournalEntry[];

  // UI state
  isLoading: boolean;
  error: string | null;
}

export interface IAppStore extends IAppState {
  // Actions per analisi (PR7: criteria opzionali, default DEFAULT_CRITERIA)
  setAnalysis: (data: ICompanyFinancials, history?: IHistoricalMetrics[], provenance?: FieldProvenance, criteria?: ICriterionConfig[]) => void;
  clearAnalysis: () => void;

  // Actions per portfolio
  addPosition: (position: Omit<IPortfolioPosition, 'id'>) => void;
  updatePosition: (id: string, updates: Partial<IPortfolioPosition>) => void;
  removePosition: (id: string) => void;
  updatePortfolioPrice: (symbol: string, newPrice: number) => void;

  // Actions per journal
  addJournalEntry: (entry: Omit<IJournalEntry, 'id'>) => void;
  updateJournalEntry: (id: string, updates: Partial<IJournalEntry>) => void;
  removeJournalEntry: (id: string) => void;

  // Actions per UI
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;

  // PR10 — storico ricerche (persistito) e bozza Analyze (session-only)
  upsertSearchHistory: (entry: ISearchHistoryEntry) => void;
  removeSearchHistory: (symbol: string) => void;
  touchSearchHistory: (symbol: string) => void; // aggiorna solo lastViewedAt (cache hit)
  saveSearchAnalysis: () => void; // salva ratios+score correnti nella voce dello storico del simbolo corrente
  setAnalyzeDraft: (draft: IAnalyzeDraft | null) => void;
  // PR14: seed idempotente dello storico con i dati mock predefiniti (AAPL, GOOGL, META, NVDA)
  seedMockHistory: () => void;
  // PR15: seed idempotente di valori demo in Portfolio e Journal
  seedDemoData: () => void;
}
