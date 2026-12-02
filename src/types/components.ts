// Props di TUTTI i componenti UI — ex dichiarazioni locali nei file .tsx dei componenti.
// Regola di naming (salvata in AGENT_INSTRUCTIONS.md): ogni interfaccia ha il prefisso I.
import type React from 'react';
import type { LucideIcon } from 'lucide-react';
import type {
  ICompanyFinancials,
  ICriterionConfig,
  FieldProvenance,
  IFinancialRatios,
  IHistoricalMetrics,
  IScreenerResult,
  IValueInvestingScore,
} from './financial';
import type { IPortfolioPosition } from './portfolio';
import type { IJournalEntry } from './journal';
import type { ISearchHistoryEntry } from './history';
import type { IChartData, IHistoryPoint } from './charts';

// ── common/error-utils ──────────────────────────────────────────────

export interface ITranslatedError {
  key: string;
  vars?: Record<string, string | number>;
}

// ── common ──────────────────────────────────────────────────────────

export interface IButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  // PR12 mobile: icona sempre visibile; con iconOnlyOnMobile la label (children) è nascosta sotto `sm`
  // → solo icona su mobile. Se children è una stringa diventa anche aria-label (accessibilità).
  icon?: React.ReactNode;
  iconOnlyOnMobile?: boolean;
}

export interface ICardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
}

export interface IConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface IEmptyStateProps {
  icon: LucideIcon;
  title: string;
  text: string;
  tip?: string;
  action?: React.ReactNode; // CTA (es. bottone/form)
}

export interface IErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  onClose?: () => void; // alert chiudibile con pulsante X
  closeLabel?: string; // aria-label del pulsante di chiusura
  action?: React.ReactNode; // CTA aggiuntiva opzionale
  compact?: boolean; // variante inline compatta (sotto un form/hero)
}

export interface IInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export interface IModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** corpo centrale: scorre dentro il pannello, header e footer restano ancorati */
  children: React.ReactNode;
  /** pulsanti ancorati in basso alla modale */
  footer?: React.ReactNode;
  size?: 'md' | 'lg' | 'xl' | '2xl';
  /** classe z dell'overlay (default z-50; la conferma eliminazione usa z-[60] per stare sopra) */
  overlayZClass?: string;
  role?: 'dialog' | 'alertdialog';
  ariaLabel?: string;
  bodyClassName?: string;
}

export interface ISelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

// ── charts ──────────────────────────────────────────────────────────

export interface IGainLossBarChartProps {
  title: string;
  subtitle?: string;
  data: IChartData[];
  valueFormatter?: (value: number) => string;
}

export interface IPortfolioPerformanceChartProps {
  title: string;
  subtitle?: string;
  data: IHistoryPoint[];
  valueFormatter?: (value: number) => string;
}

export interface ISectorPieChartProps {
  title: string;
  subtitle?: string;
  data: IChartData[];
  valueFormatter?: (value: number) => string;
}

// ── modules/analyze ─────────────────────────────────────────────────

export interface IConfirmDeleteModalProps {
  entry: ISearchHistoryEntry;
  onCancel: () => void;
  onConfirm: () => void;
}

export interface IFinancialsPanelProps {
  value: ICompanyFinancials;
  onChange: (patch: Partial<ICompanyFinancials>) => void;
  // PR13: se presente, i campi mancanti vengono evidenziati e riepilogati in testa
  provenance?: FieldProvenance | null;
  // criteri di valutazione come tab interna del pannello (prima era un Card separato)
  criteria: ICriterionConfig[];
  // pulsante trash a destra della tablist interna: pulisce la ricerca senza scorrere la pagina
  onClearSearch?: () => void;
}

export interface IHistoryModalProps {
  onClose: () => void;
  onSelect: (entry: ISearchHistoryEntry) => void;
  // PR12 variante: mode "compare" = la modale si apre da Compare ("+Add da history"),
  // selezionare una voce la AGGIUNGE ai simboli (via onPickSymbol) e la modale resta aperta;
  // le voci già presenti in pickedSymbols sono disabilitate e marchiate "Aggiunto"
  mode?: 'single' | 'compare';
  onPickSymbol?: (symbol: string) => void;
  pickedSymbols?: string[];
}

export interface IHistoryPanelProps {
  onOpenSingle: (entry: ISearchHistoryEntry) => void;
  onOpenCompare: (entry: ISearchHistoryEntry) => void;
}

export interface IHistoryRowProps {
  entry: ISearchHistoryEntry;
  // PR12 variante: in HistoryPanel la riga NON è un link (c'è il pulsante "Apri in single") → selectable=false
  onSelect?: (entry: ISearchHistoryEntry) => void;
  selectable?: boolean;
  actions?: React.ReactNode; // bottoni a destra (refresh/delete in modale, apri in single/compare nel pannello)
  // PR12 variante: in modale "compare" le voci già aggiunte sono disabilitate e marchiate
  disabled?: boolean;
  disabledLabel?: string;
  // In History (elenco alfabetico per nome società) nome in testa e ticker sotto;
  // nella modale picker resta ticker in testa (default false)
  nameFirst?: boolean;
}

export interface ITickerSearchProps {
  // PR7: l'hero CARICA i dati nel pannello (bozza editabile), non analizza
  // PR10: fromCache=true quando i dati arrivano dallo storico locale (nessuna chiamata API)
  // PR14: fetchedAtOverride preserva la data dello scarico quando si usa un dato mock
  onDataLoaded: (data: ICompanyFinancials, history: IHistoricalMetrics[], provenance: FieldProvenance, fromCache?: boolean, fetchedAt?: string) => void;
  onSearchingChange?: (searching: boolean) => void;
}

// ── modules/fundamental-analysis ────────────────────────────────────

export interface IRatiosDisplayProps {
  ratios: IFinancialRatios;
}

export interface IVerdictCardProps {
  score: IValueInvestingScore;
  history?: IHistoricalMetrics[] | null; // trend 10y da FMP (PR2)
  reportDate?: string; // data del report dei fondamentali
  provenance?: FieldProvenance | null; // badge provenance compatto
}

// ── modules/journal ─────────────────────────────────────────────────

export interface IEditJournalModalProps {
  isOpen: boolean;
  entry: IJournalEntry | null;
  onClose: () => void;
  onSubmit: (id: string, updates: Partial<IJournalEntry>) => void;
}

export interface IJournalEntryCardProps {
  entry: IJournalEntry;
  onEdit: (entry: IJournalEntry) => void;
  onDelete: (id: string) => void;
}

export interface IJournalEntryFormProps {
  initialData?: IJournalEntry;
  onSubmit: (data: Omit<IJournalEntry, 'id'>) => void;
  onCancel: () => void;
  // embedded: dentro una modale (Modal comune) — niente Card né azioni proprie:
  // il titolo è l'header della modale e i pulsanti sono il footer ancorato in basso.
  // formId: id del <form> per collegare il pulsante submit del footer (attributo form).
  embedded?: boolean;
  formId?: string;
}

export interface IJournalFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  typeFilter: string;
  onTypeFilterChange: (value: string) => void;
  tagFilter: string;
  onTagFilterChange: (value: string) => void;
}

export interface IJournalListProps {
  onAddEntry?: () => void; // CTA dell'empty state (PR5)
}

// ── modules/portfolio ───────────────────────────────────────────────

// Stato locale del form "aggiungi posizione" (ex AddPositionForm.tsx)
export interface IFormState {
  symbol: string;
  companyName: string;
  shares: string;
  avgCostPerShare: string;
  currentPrice: string;
  sector: string;
  purchaseDate: string;
  notes: string;
}

export interface IAddPositionFormProps {
  onSuccess?: () => void;
  // Modalità controlled: se `isOpen` è passato, il componente NON renderizza il
  // pulsante (la pagina lo mette nel header a destra del titolo, come "New Entry"
  // in Journal) e non gestisce da solo aperto/chiuso — lo comunica via onOpenChange.
  // Il pannello aperto resta renderizzato dalla pagina sotto il titolo.
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface IEditPositionModalProps {
  position: IPortfolioPosition | null;
  onClose: () => void;
}

export interface IPositionCardProps {
  position: IPortfolioPosition;
  onEdit: (position: IPortfolioPosition) => void;
  onDelete: (id: string) => void;
}

export interface ISectorAllocationChartProps {
  positions: IPortfolioPosition[];
}

// ── modules/screener ────────────────────────────────────────────────

export interface IScreenerComparisonTableProps {
  results: IScreenerResult[];
}

export interface IScreenerInputProps {
  onScreenerRun: (symbols: string[]) => void;
  isLoading: boolean;
  // PR11: simboli pre-compilati (es. "Apri in compare" dallo storico); il parent usa `key` per remountare
  initialSymbols?: string[];
}
