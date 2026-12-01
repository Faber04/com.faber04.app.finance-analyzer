import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ANALYSIS_REQUIRED_FIELDS, assessDataQuality } from '@/utils/data-quality';
import { getMockData, isMockProvenance, MOCK_SYMBOLS } from '@/data/mock';

// mock localStorage prima di importare lo store (come search-history.test.ts)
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

describe('dati mock predefiniti (PR14)', () => {
  it('MOCK_SYMBOLS contiene esattamente AAPL, GOOGL, META, NVDA', () => {
    expect([...MOCK_SYMBOLS].sort()).toEqual(['AAPL', 'GOOGL', 'META', 'NVDA']);
  });

  it('getMockData è case-insensitive e torna undefined per simboli non mock', () => {
    expect(getMockData('aapl')?.symbol).toBe('AAPL');
    expect(getMockData('  nvda ')?.symbol).toBe('NVDA');
    expect(getMockData('TSLA')).toBeUndefined();
  });

  it.each([...MOCK_SYMBOLS])('dataset %s: shape valida (financials + provenance + history)', (sym) => {
    const m = getMockData(sym);
    expect(m).toBeDefined();
    expect(m!.symbol).toBe(sym);
    expect(m!.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    const f = m!.financials;
    expect(f.symbol).toBe(sym);
    expect(f.companyName.length).toBeGreaterThan(0);
    // tutti i campi required dell'analisi sono presenti e validi
    for (const field of ANALYSIS_REQUIRED_FIELDS) {
      const v = (f as unknown as Record<string, unknown>)[field];
      if (field === 'reportDate') {
        expect(typeof v).toBe('string');
        expect(Number.isNaN(new Date(v as string).getTime())).toBe(false);
      } else {
        expect(typeof v).toBe('number');
        expect(Number.isFinite(v as number)).toBe(true);
      }
    }

    // history: max 10 anni, ordinata dal più recente, campi nullable
    expect(m!.history.length).toBeGreaterThan(0);
    expect(m!.history.length).toBeLessThanOrEqual(10);
    const dates = m!.history.map((h) => h.date);
    expect([...dates].sort().reverse()).toEqual(dates);

    // provenance: solo sorgenti valide e almeno un campo 'mock'
    for (const v of Object.values(m!.provenance)) {
      expect(['api', 'derived', 'missing', 'manual', 'mock']).toContain(v);
    }
    expect(isMockProvenance(m!.provenance)).toBe(true);
  });

  it.each([...MOCK_SYMBOLS])('data-quality: i campi mock non sono missing né zero-sospetti (%s)', (sym) => {
    const m = getMockData(sym)!;
    const q = assessDataQuality(m.financials, m.provenance);
    expect(q.missing).toEqual([]);
    expect(q.zeroSuspect).toEqual([]);
  });
});

describe('seedMockHistory nello store (PR14)', () => {
  beforeEach(async () => {
    for (const k of Object.keys(mem)) delete mem[k];
    vi.resetModules();
    await import('@/store');
  });

  it('seed-a le 4 voci mock ed è idempotente', async () => {
    const { useAppStore } = await import('@/store');
    useAppStore.getState().seedMockHistory();
    let s = useAppStore.getState().searchHistory;
    expect(s.map((e) => e.symbol).sort()).toEqual(['AAPL', 'GOOGL', 'META', 'NVDA']);
    const aapl = s.find((e) => e.symbol === 'AAPL')!;
    expect(isMockProvenance(aapl.provenance)).toBe(true);
    expect(aapl.fetchedAt).toBe(getMockData('AAPL')!.fetchedAt);
    expect(aapl.history?.length).toBeGreaterThan(0);

    useAppStore.getState().seedMockHistory(); // seconda chiamata: niente duplicati
    s = useAppStore.getState().searchHistory;
    expect(s).toHaveLength(4);
  });

  it('non sovrascrive voci esistenti (reali o custom) e non le duplica', async () => {
    const { useAppStore } = await import('@/store');
    const base = {
      searchedAt: '2026-01-01T00:00:00.000Z',
      lastViewedAt: '2026-01-01T00:00:00.000Z',
      fetchedAt: '2026-01-01T00:00:00.000Z',
      analysis: null,
    };
    useAppStore.getState().upsertSearchHistory({
      ...base,
      symbol: 'AAPL',
      companyName: 'Custom AAPL',
      financials: { symbol: 'AAPL', companyName: 'Custom AAPL' },
    } as never);
    useAppStore.getState().upsertSearchHistory({
      ...base,
      symbol: 'MSFT',
      companyName: 'Microsoft',
      financials: { symbol: 'MSFT', companyName: 'Microsoft' },
    } as never);

    useAppStore.getState().seedMockHistory();
    const s = useAppStore.getState().searchHistory;
    expect(s).toHaveLength(5); // AAPL custom + MSFT + GOOGL/META/NVDA mock
    expect(s.find((e) => e.symbol === 'AAPL')?.companyName).toBe('Custom AAPL');
    expect(s.find((e) => e.symbol === 'MSFT')?.companyName).toBe('Microsoft');
  });

  it('removeSearchHistory su un simbolo mock → deletedMockSymbols, e il seed non lo reinserisce', async () => {
    const { useAppStore } = await import('@/store');
    useAppStore.getState().seedMockHistory();
    useAppStore.getState().removeSearchHistory('aapl');
    expect(useAppStore.getState().searchHistory.map((e) => e.symbol)).toEqual(['GOOGL', 'META', 'NVDA']);
    expect(useAppStore.getState().deletedMockSymbols).toEqual(['AAPL']);

    useAppStore.getState().seedMockHistory();
    expect(useAppStore.getState().searchHistory.find((e) => e.symbol === 'AAPL')).toBeUndefined();
    expect(useAppStore.getState().searchHistory).toHaveLength(3);
  });

  it('removeSearchHistory su un simbolo NON mock non popola deletedMockSymbols', async () => {
    const { useAppStore } = await import('@/store');
    useAppStore.getState().upsertSearchHistory({
      symbol: 'MSFT',
      companyName: 'Microsoft',
      searchedAt: '2026-01-01T00:00:00.000Z',
      lastViewedAt: '2026-01-01T00:00:00.000Z',
      fetchedAt: '2026-01-01T00:00:00.000Z',
      financials: { symbol: 'MSFT' },
      analysis: null,
    } as never);
    useAppStore.getState().removeSearchHistory('MSFT');
    expect(useAppStore.getState().deletedMockSymbols).toEqual([]);
  });

  it('deletedMockSymbols è persistito in fa:v1:app', async () => {
    const { useAppStore } = await import('@/store');
    useAppStore.getState().seedMockHistory();
    useAppStore.getState().removeSearchHistory('NVDA');
    useAppStore.getState().setLoading(true); // forza la scrittura persist
    const persisted = JSON.parse(mem['fa:v1:app']);
    expect(persisted.state.deletedMockSymbols).toEqual(['NVDA']);
    expect(persisted.state.searchHistory).toHaveLength(3);
  });
});
