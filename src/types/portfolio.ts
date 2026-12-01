// Tipi del dominio Portfolio (ex types/index.ts + data/demo.ts)

export interface IPortfolioPosition {
  id: string;
  symbol: string;
  companyName: string;
  shares: number;
  avgCostPerShare: number;
  currentPrice: number;
  sector?: string;
  purchaseDate: string;
  notes?: string;
}

export interface IPortfolio {
  positions: IPortfolioPosition[];
  totalValue: number;
  totalCost: number;
  totalGainLoss: number;
  totalGainLossPercent: number;
}

// Posizione demo seedata all'avvio (PR15, ex data/demo.ts)
export interface IDemoPosition extends Omit<IPortfolioPosition, 'id' | 'currentPrice'> {
  id: string; // stabile: demo_pos_<SYMBOL>
  fallbackPrice: number; // usata se il simbolo non è nei dati mock
}
