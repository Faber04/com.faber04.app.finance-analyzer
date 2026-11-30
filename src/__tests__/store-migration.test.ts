import { describe, expect, it, vi } from 'vitest';

// mock localStorage prima di importare lo store
const mem: Record<string, string> = {};
vi.stubGlobal('localStorage', {
  getItem: (k: string) => (k in mem ? mem[k] : null),
  setItem: (k: string, v: string) => {
    mem[k] = String(v);
  },
  removeItem: (k: string) => {
    delete mem[k];
  },
  clear: () => {
    for (const k of Object.keys(mem)) delete mem[k];
  },
});

const LEGACY_KEY = 'com.faber04.finance-analyzer-storage';
const NEW_KEY = 'fa:v1:app';

describe('migrazione localStorage legacy → fa:v1:app', () => {
  it('copia portfolio/journal nella nuova chiave versionata e rimuove la vecchia', async () => {
    mem[LEGACY_KEY] = JSON.stringify({
      state: {
        portfolio: { positions: [{ id: 'p1', symbol: 'AAPL' }], totalValue: 0, totalCost: 0, totalGainLoss: 0, totalGainLossPercent: 0 },
        journalEntries: [{ id: 'j1' }],
      },
      version: 0,
    });
    vi.resetModules();
    const { useAppStore } = await import('@/store');
    useAppStore.getState().setLoading(true); // forza una scrittura persist

    const migrated = mem[NEW_KEY];
    expect(migrated).toBeDefined();
    const parsed = JSON.parse(migrated);
    expect(parsed.version).toBe(2); // PR10: version bump per searchHistory
    expect(parsed.state.portfolio.positions[0].symbol).toBe('AAPL');
    expect(parsed.state.journalEntries[0].id).toBe('j1');
    expect(mem[LEGACY_KEY]).toBeUndefined(); // chiave vecchia rimossa
  });

  it('non sovrascrive fa:v1:app se già presente', async () => {
    mem[NEW_KEY] = JSON.stringify({ state: { portfolio: { positions: [] } }, version: 1 });
    mem[LEGACY_KEY] = JSON.stringify({ state: { portfolio: { positions: [{ id: 'old' }] } }, version: 0 });
    vi.resetModules();
    await import('@/store');

    expect(JSON.parse(mem[NEW_KEY]).state.portfolio.positions).toHaveLength(0);
    expect(mem[LEGACY_KEY]).toBeUndefined();
  });
});

describe('migrazione v1 → v2 (PR10: searchHistory)', () => {
  it('da v1 aggiunge searchHistory: [] e conserva portfolio/journal', async () => {
    mem[NEW_KEY] = JSON.stringify({
      state: {
        portfolio: { positions: [{ id: 'p1', symbol: 'AAPL' }] },
        journalEntries: [{ id: 'j1' }],
      },
      version: 1,
    });
    vi.resetModules();
    const { useAppStore } = await import('@/store');
    useAppStore.getState().setLoading(true); // forza una scrittura persist

    const state = useAppStore.getState();
    expect(state.searchHistory).toEqual([]);
    expect(state.portfolio.positions[0].symbol).toBe('AAPL');
    expect(state.journalEntries[0].id).toBe('j1');
    // persistito su disco in version 2 con searchHistory incluso
    const persisted = JSON.parse(mem[NEW_KEY]);
    expect(persisted.version).toBe(2);
    expect(persisted.state.searchHistory).toEqual([]);
    // analyzeDraft NON è persistito (session-only)
    expect('analyzeDraft' in persisted.state).toBe(false);
  });

  it('da v2 conserva lo storico esistente', async () => {
    mem[NEW_KEY] = JSON.stringify({
      state: {
        portfolio: { positions: [] },
        journalEntries: [],
        searchHistory: [{ symbol: 'AAPL', companyName: 'Apple', searchedAt: '2026-11-01', lastViewedAt: '2026-11-02', fetchedAt: '2026-11-02', financials: { symbol: 'AAPL' } }],
      },
      version: 2,
    });
    vi.resetModules();
    const { useAppStore } = await import('@/store');

    expect(useAppStore.getState().searchHistory).toHaveLength(1);
    expect(useAppStore.getState().searchHistory[0].symbol).toBe('AAPL');
  });
});
