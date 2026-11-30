import { beforeEach, describe, expect, it, vi } from 'vitest';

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

const NEW_KEY = 'fa:v1:app';

const entry = (symbol: string, over: Record<string, unknown> = {}) => ({
  symbol,
  companyName: `${symbol} Inc`,
  searchedAt: '2026-11-01T00:00:00.000Z',
  lastViewedAt: '2026-11-01T00:00:00.000Z',
  fetchedAt: '2026-11-01T00:00:00.000Z',
  financials: { symbol, companyName: `${symbol} Inc` },
  ...over,
});

describe('searchHistory store (PR10)', () => {
  beforeEach(async () => {
    for (const k of Object.keys(mem)) delete mem[k];
    vi.resetModules();
    await import('@/store');
  });

  it('upsertSearchHistory aggiunge una nuova voce', async () => {
    const { useAppStore } = await import('@/store');
    useAppStore.getState().upsertSearchHistory(entry('AAPL') as never);
    const s = useAppStore.getState().searchHistory;
    expect(s).toHaveLength(1);
    expect(s[0].symbol).toBe('AAPL');
  });

  it('upsert sulla stessa symbol aggiorna la voce (niente duplicati)', async () => {
    const { useAppStore } = await import('@/store');
    useAppStore.getState().upsertSearchHistory(entry('AAPL') as never);
    useAppStore.getState().upsertSearchHistory(entry('AAPL', { companyName: 'Apple Inc', lastViewedAt: '2026-11-30T00:00:00.000Z' }) as never);
    useAppStore.getState().upsertSearchHistory(entry('MSFT') as never);
    const s = useAppStore.getState().searchHistory;
    expect(s).toHaveLength(2);
    const aapl = s.find((e) => e.symbol === 'AAPL');
    expect(aapl?.companyName).toBe('Apple Inc');
    expect(aapl?.lastViewedAt).toBe('2026-11-30T00:00:00.000Z');
  });

  it('removeSearchHistory elimina per symbol (case-insensitive)', async () => {
    const { useAppStore } = await import('@/store');
    useAppStore.getState().upsertSearchHistory(entry('AAPL') as never);
    useAppStore.getState().upsertSearchHistory(entry('MSFT') as never);
    useAppStore.getState().removeSearchHistory('aapl');
    const s = useAppStore.getState().searchHistory;
    expect(s.map((e) => e.symbol)).toEqual(['MSFT']);
  });

  it('touchSearchHistory aggiorna solo lastViewedAt (cache hit, niente refetch)', async () => {
    const { useAppStore } = await import('@/store');
    useAppStore.getState().upsertSearchHistory(entry('AAPL', { fetchedAt: '2026-11-01T00:00:00.000Z' }) as never);
    useAppStore.getState().touchSearchHistory('AAPL');
    const e = useAppStore.getState().searchHistory[0];
    expect(e.lastViewedAt).not.toBe('2026-11-01T00:00:00.000Z'); // aggiornata a ora
    expect(e.fetchedAt).toBe('2026-11-01T00:00:00.000Z'); // dati NON refetchati
  });

  it('saveSearchAnalysis salva ratios+score nella voce del simbolo corrente', async () => {
    const { useAppStore } = await import('@/store');
    useAppStore.getState().upsertSearchHistory(entry('AAPL') as never);
    useAppStore.getState().setAnalysis(
      {
        symbol: 'AAPL', companyName: 'Apple Inc', revenue: 1000, netIncome: 100,
        totalAssets: 2000, totalLiabilities: 800, shareholdersEquity: 1200, longTermDebt: 300,
        currentAssets: 600, currentLiabilities: 300, eps: 5, bookValuePerShare: 20,
        currentPrice: 40, sharesOutstanding: 20, reportDate: '2026-12-31',
      },
      undefined,
      { revenue: 'api' }
    );
    useAppStore.getState().saveSearchAnalysis();
    const e = useAppStore.getState().searchHistory.find((x) => x.symbol === 'AAPL');
    expect(e?.analysis).toBeDefined();
    expect(e?.analysis?.score.symbol).toBe('AAPL');
    expect(e?.analysis?.ratios.pe).not.toBeNull();
    expect(e?.analysis?.analyzedAt).toBeTruthy();
  });

  it('searchHistory è persistito in fa:v1:app v2; analyzeDraft no', async () => {
    const { useAppStore } = await import('@/store');
    useAppStore.getState().upsertSearchHistory(entry('AAPL') as never);
    useAppStore.getState().setAnalyzeDraft({ financials: { symbol: 'AAPL' } as never });
    useAppStore.getState().setLoading(true); // forza scrittura persist
    const persisted = JSON.parse(mem[NEW_KEY]);
    expect(persisted.version).toBe(2);
    expect(persisted.state.searchHistory).toHaveLength(1);
    expect('analyzeDraft' in persisted.state).toBe(false); // session-only
    // ma in memoria c'è
    expect(useAppStore.getState().analyzeDraft?.financials.symbol).toBe('AAPL');
  });

  it('setAnalyzeDraft(null) pulisce la bozza (nuova ricerca)', async () => {
    const { useAppStore } = await import('@/store');
    useAppStore.getState().setAnalyzeDraft({ financials: { symbol: 'AAPL' } as never });
    useAppStore.getState().setAnalyzeDraft(null);
    expect(useAppStore.getState().analyzeDraft).toBeNull();
  });
});
