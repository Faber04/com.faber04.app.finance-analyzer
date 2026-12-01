// Tipi dei grafici (Recharts) — ex declaraciones locali in components/charts/*
// Nota: IChartData era declaró identico in GainLossBarChart e SectorPieChart → unificato qui.

export interface IChartData {
  name: string;
  value: number;
}

export interface IProcessedSector extends IChartData {
  percent: number;
}

export interface IHistoryPoint {
  date: string;
  value: number;
}

export interface ISectorData {
  name: string;
  value: number; // valore in euro
  percent: number; // % sul totale
}
