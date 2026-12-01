import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  AnalyzeDraft,
  AppState,
  CompanyFinancials,
  CriterionConfig,
  FieldProvenance,
  HistoricalMetrics,
  PortfolioPosition,
  JournalEntry,
  SearchHistoryEntry
} from '@/types';
import { calculateFinancialRatios, analyzeValueInvesting } from '@/utils/financial-calculations';
import { MOCK_SYMBOLS, getMockData } from '@/data/mock';
import { DEMO_JOURNAL_ENTRIES, DEMO_POSITIONS, isDemoId } from '@/data/demo';

// localStorage versionata fa:v1:* — migrazione best-effort dalla chiave legacy
const STORAGE_KEY = 'fa:v1:app';
const LEGACY_STORAGE_KEY = 'com.faber04.finance-analyzer-storage';

function migrateLegacyStorage(): void {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return;
    if (!localStorage.getItem(STORAGE_KEY)) {
      const parsed = JSON.parse(raw);
      const legacyState = parsed?.state ?? parsed;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: legacyState, version: 1 }));
    }
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // migrazione best-effort: in caso di errore si riparte da zero
  }
}
migrateLegacyStorage();

interface AppStore extends AppState {
  // Actions per analisi (PR7: criteria opzionali, default DEFAULT_CRITERIA)
  setAnalysis: (data: CompanyFinancials, history?: HistoricalMetrics[], provenance?: FieldProvenance, criteria?: CriterionConfig[]) => void;
  clearAnalysis: () => void;
  
  // Actions per portfolio
  addPosition: (position: Omit<PortfolioPosition, 'id'>) => void;
  updatePosition: (id: string, updates: Partial<PortfolioPosition>) => void;
  removePosition: (id: string) => void;
  updatePortfolioPrice: (symbol: string, newPrice: number) => void;
  
  // Actions per journal
  addJournalEntry: (entry: Omit<JournalEntry, 'id'>) => void;
  updateJournalEntry: (id: string, updates: Partial<JournalEntry>) => void;
  removeJournalEntry: (id: string) => void;
  
  // Actions per UI
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;

  // PR10 — storico ricerche (persistito) e bozza Analyze (session-only)
  upsertSearchHistory: (entry: SearchHistoryEntry) => void;
  removeSearchHistory: (symbol: string) => void;
  touchSearchHistory: (symbol: string) => void; // aggiorna solo lastViewedAt (cache hit)
  saveSearchAnalysis: () => void; // salva ratios+score correnti nella voce dello storico del simbolo corrente
  setAnalyzeDraft: (draft: AnalyzeDraft | null) => void;
  // PR14: seed idempotente dello storico con i dati mock predefiniti (AAPL, GOOGL, META, NVDA)
  seedMockHistory: () => void;
  // PR15: seed idempotente di valori demo in Portfolio e Journal
  seedDemoData: () => void;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      // Initial state
      currentAnalysis: null,
      currentRatios: null,
      currentScore: null,
      currentProvenance: null,
      currentHistory: null,
      searchHistory: [],
      analyzeDraft: null,
      deletedMockSymbols: [],
      deletedDemoIds: [],
      portfolio: {
        positions: [],
        totalValue: 0,
        totalCost: 0,
        totalGainLoss: 0,
        totalGainLossPercent: 0,
      },
      journalEntries: [],
      isLoading: false,
      error: null,

      // Analisi
      setAnalysis: (data, history, provenance, criteria) => {
        // PR13: la provenance rende i calcoli null-safe sui campi mancanti (N/A, non 0 fittizi)
        const ratios = calculateFinancialRatios(data, provenance);
        const score = analyzeValueInvesting(data, ratios, history, criteria, provenance);

        set({
          currentAnalysis: data,
          currentRatios: ratios,
          currentScore: score,
          currentProvenance: provenance ?? null,
          currentHistory: history ?? null,
          error: null,
        });
      },

      clearAnalysis: () => {
        set({
          currentAnalysis: null,
          currentRatios: null,
          currentScore: null,
          currentProvenance: null,
          currentHistory: null,
        });
      },

      // Portfolio
      addPosition: (position) => {
        const id = `pos_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const newPosition = { ...position, id };
        
        set((state) => {
          const positions = [...state.portfolio.positions, newPosition];
          return {
            portfolio: calculatePortfolioTotals(positions),
          };
        });
      },

      updatePosition: (id, updates) => {
        set((state) => {
          const positions = state.portfolio.positions.map((pos) =>
            pos.id === id ? { ...pos, ...updates } : pos
          );
          return {
            portfolio: calculatePortfolioTotals(positions),
          };
        });
      },

      removePosition: (id) => {
        set((state) => {
          const positions = state.portfolio.positions.filter((pos) => pos.id !== id);
          return {
            portfolio: calculatePortfolioTotals(positions),
            // PR15: se l'utente elimina una posizione demo, il seed non la reinserisce
            deletedDemoIds:
              isDemoId(id) && !state.deletedDemoIds.includes(id)
                ? [...state.deletedDemoIds, id]
                : state.deletedDemoIds,
          };
        });
      },

      updatePortfolioPrice: (symbol, newPrice) => {
        set((state) => {
          const positions = state.portfolio.positions.map((pos) =>
            pos.symbol === symbol ? { ...pos, currentPrice: newPrice } : pos
          );
          return {
            portfolio: calculatePortfolioTotals(positions),
          };
        });
      },

      // Journal
      addJournalEntry: (entry) => {
        const id = `journal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        set((state) => ({
          journalEntries: [{ ...entry, id }, ...state.journalEntries],
        }));
      },

      updateJournalEntry: (id, updates) => {
        set((state) => ({
          journalEntries: state.journalEntries.map((entry) =>
            entry.id === id ? { ...entry, ...updates } : entry
          ),
        }));
      },

      removeJournalEntry: (id) => {
        set((state) => ({
          journalEntries: state.journalEntries.filter((entry) => entry.id !== id),
          // PR15: se l'utente elimina una voce journal demo, il seed non la reinserisce
          deletedDemoIds:
            isDemoId(id) && !state.deletedDemoIds.includes(id)
              ? [...state.deletedDemoIds, id]
              : state.deletedDemoIds,
        }));
      },

      // UI
      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),

      // PR10 — storico ricerche (persistito, non scade) e bozza Analyze
      upsertSearchHistory: (entry) => {
        set((state) => {
          const idx = state.searchHistory.findIndex((e) => e.symbol === entry.symbol);
          if (idx === -1) return { searchHistory: [entry, ...state.searchHistory] };
          const next = [...state.searchHistory];
          next[idx] = entry;
          return { searchHistory: next };
        });
      },

      removeSearchHistory: (symbol) => {
        const sym = symbol.toUpperCase();
        set((state) => ({
          searchHistory: state.searchHistory.filter((e) => e.symbol !== sym),
          // PR14: se l'utente elimina una voce mock, il seed all'avvio non la reinserisce
          deletedMockSymbols:
            MOCK_SYMBOLS.includes(sym) && !state.deletedMockSymbols.includes(sym)
              ? [...state.deletedMockSymbols, sym]
              : state.deletedMockSymbols,
        }));
      },

      touchSearchHistory: (symbol) => {
        const sym = symbol.toUpperCase();
        const now = new Date().toISOString();
        set((state) => ({
          searchHistory: state.searchHistory.map((e) =>
            e.symbol === sym ? { ...e, lastViewedAt: now } : e
          ),
        }));
      },

      saveSearchAnalysis: () => {
        const { currentAnalysis, currentRatios, currentScore, searchHistory } = get();
        if (!currentAnalysis || !currentRatios || !currentScore) return;
        const analyzedAt = new Date().toISOString();
        const ratios = currentRatios;
        const score = currentScore;
        set({
          searchHistory: searchHistory.map((e) =>
            e.symbol === currentAnalysis.symbol
              ? { ...e, analysis: { ratios, score, analyzedAt } }
              : e
          ),
        });
      },

      setAnalyzeDraft: (draft) => set({ analyzeDraft: draft }),

      // PR14: seed idempotente — inserisce le voci mock mancanti (mai sovrascrive
      // voci esistenti, mai reinserisce simboli eliminati dall'utente)
      seedMockHistory: () => {
        const { searchHistory, deletedMockSymbols } = get();
        const existing = new Set(searchHistory.map((e) => e.symbol));
        const seeds: SearchHistoryEntry[] = [];
        for (const sym of MOCK_SYMBOLS) {
          if (existing.has(sym) || deletedMockSymbols.includes(sym)) continue;
          const m = getMockData(sym);
          if (!m) continue;
          seeds.push({
            symbol: m.symbol,
            companyName: m.financials.companyName,
            sector: m.financials.sector,
            searchedAt: m.fetchedAt,
            lastViewedAt: m.fetchedAt,
            fetchedAt: m.fetchedAt,
            financials: m.financials,
            history: m.history,
            provenance: m.provenance,
            analysis: null,
          });
        }
        if (seeds.length > 0) {
          set((state) => ({ searchHistory: [...seeds, ...state.searchHistory] }));
        }
      },

      // PR15: seed idempotente di valori demo in Portfolio e Journal — inserisce solo
      // le voci con id demo mancanti e non eliminate dall'utente; non tocca mai le
      // voci reali. Il currentPrice delle posizioni demo viene dai dati mock (PR14).
      seedDemoData: () => {
        const state = get();
        const deleted = new Set(state.deletedDemoIds);

        const posIds = new Set(state.portfolio.positions.map((p) => p.id));
        const newPositions: PortfolioPosition[] = DEMO_POSITIONS.filter(
          (d) => !posIds.has(d.id) && !deleted.has(d.id)
        ).map((d) => {
          const { id, symbol, fallbackPrice, ...rest } = d;
          const currentPrice = getMockData(symbol)?.financials.currentPrice ?? fallbackPrice;
          return { id, symbol, ...rest, currentPrice };
        });

        const entryIds = new Set(state.journalEntries.map((e) => e.id));
        const newEntries = DEMO_JOURNAL_ENTRIES.filter(
          (d) => !entryIds.has(d.id) && !deleted.has(d.id)
        );

        if (newPositions.length === 0 && newEntries.length === 0) return;
        set((s) => ({
          portfolio: newPositions.length
            ? calculatePortfolioTotals([...s.portfolio.positions, ...newPositions])
            : s.portfolio,
          journalEntries: newEntries.length ? [...newEntries, ...s.journalEntries] : s.journalEntries,
        }));
      },
    }),
    {
      name: STORAGE_KEY,
      version: 2,
      // v1 → v2: aggiunge searchHistory allo stato esistente (partialize lo include)
      migrate: (persistedState, version) => {
        if (version < 2) {
          return { ...(persistedState as object), searchHistory: [] } as never;
        }
        return persistedState as never;
      },
      partialize: (state) => ({
        portfolio: state.portfolio,
        journalEntries: state.journalEntries,
        searchHistory: state.searchHistory,
        deletedMockSymbols: state.deletedMockSymbols, // PR14
        deletedDemoIds: state.deletedDemoIds, // PR15
        // analyzeDraft volutamente NON persistito: session-only (PR10)
      }),
    }
  )
);

// Helper per calcolare i totali del portfolio
function calculatePortfolioTotals(positions: PortfolioPosition[]) {
  const totalValue = positions.reduce(
    (sum, pos) => sum + pos.shares * pos.currentPrice,
    0
  );
  const totalCost = positions.reduce(
    (sum, pos) => sum + pos.shares * pos.avgCostPerShare,
    0
  );
  const totalGainLoss = totalValue - totalCost;
  const totalGainLossPercent = totalCost !== 0 ? (totalGainLoss / totalCost) * 100 : 0;

  return {
    positions,
    totalValue,
    totalCost,
    totalGainLoss,
    totalGainLossPercent,
  };
}
