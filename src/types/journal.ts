// Tipi del dominio Journal (ex types/index.ts + data/demo.ts)

export interface IJournalEntry {
  id: string;
  symbol: string;
  companyName: string;
  type: 'buy' | 'sell' | 'note';
  date: string;
  shares?: number;
  pricePerShare?: number;

  // Thesis di investimento
  thesis: string;
  targetPrice?: number;
  stopLoss?: number;

  // Retrospettiva
  outcome?: 'success' | 'failure' | 'learning';
  lessonsLearned?: string;

  tags?: string[];
}

// Voce journal demo seedata all'avvio (PR15, ex data/demo.ts)
export interface IDemoJournalEntry extends Omit<IJournalEntry, 'id'> {
  id: string; // stabile: demo_journal_<n>
}
