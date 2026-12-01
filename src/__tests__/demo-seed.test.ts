import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_JOURNAL_ENTRIES, DEMO_POSITIONS, isDemoId } from '@/data/demo';
import { getMockData } from '@/data/mock';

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

describe('valori demo Portfolio/Journal (PR15)', () => {
  it('isDemoId riconosce gli id demo', () => {
    expect(isDemoId('demo_pos_AAPL')).toBe(true);
    expect(isDemoId('demo_journal_1')).toBe(true);
    expect(isDemoId('pos_123_abc')).toBe(false);
  });

  it('le posizioni demo usano i simboli dei dati mock', () => {
    for (const d of DEMO_POSITIONS) {
      expect(getMockData(d.symbol)).toBeDefined();
    }
  });

  describe('seedDemoData nello store', () => {
    beforeEach(async () => {
      for (const k of Object.keys(mem)) delete mem[k];
      vi.resetModules();
      await import('@/store');
    });

    it('seed-a 4 posizioni e 3 note journal con id stabili e prezzo dai mock', async () => {
      const { useAppStore } = await import('@/store');
      useAppStore.getState().seedDemoData();
      const s = useAppStore.getState();
      expect(s.portfolio.positions.map((p) => p.id).sort()).toEqual(
        DEMO_POSITIONS.map((d) => d.id).sort()
      );
      expect(s.journalEntries.map((e) => e.id).sort()).toEqual(
        DEMO_JOURNAL_ENTRIES.map((d) => d.id).sort()
      );
      const aapl = s.portfolio.positions.find((p) => p.id === 'demo_pos_AAPL')!;
      expect(aapl.currentPrice).toBe(getMockData('AAPL')!.financials.currentPrice);
      expect(aapl.symbol).toBe('AAPL');
      // totali calcolati (non zero)
      expect(s.portfolio.totalValue).toBeGreaterThan(0);
      expect(s.portfolio.totalCost).toBeGreaterThan(0);
      // tag demo sulle note journal
      for (const e of s.journalEntries) expect(e.tags).toContain('demo');
    });

    it('è idempotente e non sovrascrive le modifiche dell\'utente', async () => {
      const { useAppStore } = await import('@/store');
      useAppStore.getState().seedDemoData();
      useAppStore.getState().updatePosition('demo_pos_AAPL', { shares: 99 });
      useAppStore.getState().seedDemoData(); // seconda chiamata
      const s = useAppStore.getState();
      expect(s.portfolio.positions).toHaveLength(4);
      expect(s.journalEntries).toHaveLength(3);
      expect(s.portfolio.positions.find((p) => p.id === 'demo_pos_AAPL')?.shares).toBe(99);
    });

    it('removePosition su una demo la registra in deletedDemoIds e il seed non la reinserisce', async () => {
      const { useAppStore } = await import('@/store');
      useAppStore.getState().seedDemoData();
      const before = useAppStore.getState().portfolio.totalValue;
      useAppStore.getState().removePosition('demo_pos_AAPL');
      let s = useAppStore.getState();
      expect(s.portfolio.positions).toHaveLength(3);
      expect(s.deletedDemoIds).toEqual(['demo_pos_AAPL']);
      expect(s.portfolio.totalValue).toBeLessThan(before); // ricalcolati senza AAPL
      useAppStore.getState().seedDemoData();
      s = useAppStore.getState();
      expect(s.portfolio.positions.find((p) => p.id === 'demo_pos_AAPL')).toBeUndefined();
      expect(s.portfolio.positions).toHaveLength(3);
    });

    it('removeJournalEntry su una demo la registra e il seed non la reinserisce', async () => {
      const { useAppStore } = await import('@/store');
      useAppStore.getState().seedDemoData();
      useAppStore.getState().removeJournalEntry('demo_journal_2');
      expect(useAppStore.getState().journalEntries).toHaveLength(2);
      expect(useAppStore.getState().deletedDemoIds).toEqual(['demo_journal_2']);
      useAppStore.getState().seedDemoData();
      expect(useAppStore.getState().journalEntries.find((e) => e.id === 'demo_journal_2')).toBeUndefined();
      expect(useAppStore.getState().journalEntries).toHaveLength(2);
    });

    it('le voci reali dell\'utente restano intatte e non finiscono in deletedDemoIds', async () => {
      const { useAppStore } = await import('@/store');
      useAppStore.getState().addPosition({
        symbol: 'MSFT',
        companyName: 'Microsoft',
        shares: 5,
        avgCostPerShare: 400,
        currentPrice: 420,
        purchaseDate: '2026-02-01',
      });
      useAppStore.getState().seedDemoData();
      let s = useAppStore.getState();
      expect(s.portfolio.positions).toHaveLength(5); // MSFT + 4 demo
      const msft = s.portfolio.positions.find((p) => p.symbol === 'MSFT')!;
      useAppStore.getState().removePosition(msft.id);
      s = useAppStore.getState();
      expect(s.deletedDemoIds).toEqual([]); // id reale → non tracciato
      expect(s.portfolio.positions).toHaveLength(4);
    });

    it('deletedDemoIds è persistito in fa:v1:app', async () => {
      const { useAppStore } = await import('@/store');
      useAppStore.getState().seedDemoData();
      useAppStore.getState().removePosition('demo_pos_NVDA');
      useAppStore.getState().setLoading(true); // forza scrittura persist
      const persisted = JSON.parse(mem['fa:v1:app']);
      expect(persisted.state.deletedDemoIds).toEqual(['demo_pos_NVDA']);
      expect(persisted.state.portfolio.positions).toHaveLength(3);
      expect(persisted.state.journalEntries).toHaveLength(3);
    });
  });
});
