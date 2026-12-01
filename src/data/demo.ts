import type { IDemoJournalEntry, IDemoPosition } from '@/types';

/**
 * Valori demo di default per Portfolio e Journal (PR15).
 *
 * Come per lo storico (PR14), l'app parte con dei dati di esempio così le
 * pagine Portfolio e Journal non sono mai vuote. Gli id sono stabili
 * (`demo_pos_*`, `demo_journal_*`): il seed è idempotente e se l'utente elimina
 * una voce demo il suo id finisce in `deletedDemoIds` nello store → non torna
 * al riavvio. Il `currentPrice` delle posizioni demo è risolto dai dati mock
 * (src/data/mock) al momento del seed, con `fallbackPrice` come ripiego.
 *
 * I testi (notes/thesis) sono in italiano: sono contenuti del journal/portfolio
 * dell'utente, non stringhe UI (l'i18n non applies).
 */


export const DEMO_POSITIONS: IDemoPosition[] = [
  {
    id: 'demo_pos_AAPL',
    symbol: 'AAPL',
    companyName: 'Apple Inc',
    shares: 10,
    avgCostPerShare: 210.5,
    fallbackPrice: 354.08,
    sector: 'Technology',
    purchaseDate: '2026-03-10',
    notes: 'Posizione demo (PR15) — puoi eliminarla, non torna al riavvio.',
  },
  {
    id: 'demo_pos_GOOGL',
    symbol: 'GOOGL',
    companyName: 'Alphabet Inc',
    shares: 15,
    avgCostPerShare: 145.2,
    fallbackPrice: 294.7,
    sector: 'Communication Services',
    purchaseDate: '2026-05-22',
    notes: 'Posizione demo (PR15) — puoi eliminarla, non torna al riavvio.',
  },
  {
    id: 'demo_pos_NVDA',
    symbol: 'NVDA',
    companyName: 'NVIDIA Corporation',
    shares: 20,
    avgCostPerShare: 95.3,
    fallbackPrice: 152.0,
    sector: 'Technology',
    purchaseDate: '2026-01-20',
    notes: 'Posizione demo (PR15) — puoi eliminarla, non torna al riavvio.',
  },
  {
    id: 'demo_pos_META',
    symbol: 'META',
    companyName: 'Meta Platforms Inc',
    shares: 8,
    avgCostPerShare: 700.0,
    fallbackPrice: 632.35,
    sector: 'Communication Services',
    purchaseDate: '2026-08-14',
    notes: 'Posizione demo (PR15) in perdita — esempio di gain/loss negativo.',
  },
];


export const DEMO_JOURNAL_ENTRIES: IDemoJournalEntry[] = [
  {
    id: 'demo_journal_1',
    symbol: 'AAPL',
    companyName: 'Apple Inc',
    type: 'buy',
    date: '2026-03-10',
    shares: 10,
    pricePerShare: 210.5,
    thesis:
      'Leader consumer/hardware con ecosistema fortissimo e buyback aggressivi. Moat da switching cost e servizi in crescita; la valutazione premium è compensata dalla qualità (ROE alto, génération di cassa).',
    targetPrice: 400,
    stopLoss: 180,
    tags: ['demo', 'quality'],
  },
  {
    id: 'demo_journal_2',
    symbol: 'NVDA',
    companyName: 'NVIDIA Corporation',
    type: 'buy',
    date: '2026-01-20',
    shares: 20,
    pricePerShare: 95.3,
    thesis:
      'Esposizione al capex AI dei grandi hyperscaler: moat nel software (CUDA) e nell\'ecosistema GPU, con crescita del fatturato trainante. Rischio: concentrazione clienti e ciclicità del ciclo capex.',
    targetPrice: 200,
    stopLoss: 100,
    tags: ['demo', 'growth'],
  },
  {
    id: 'demo_journal_3',
    symbol: 'GOOGL',
    companyName: 'Alphabet Inc',
    type: 'note',
    date: '2026-06-02',
    thesis:
      'Da watchlist: advertising resiliente, cloud in crescita e buyback in corso. Possibile ingresso su ritracciamento verso il fair value stimato.',
    tags: ['demo', 'watchlist'],
  },
];

/** true se l'id è di una voce demo (seed PR15) */
export const isDemoId = (id: string): boolean => id.startsWith('demo_');
