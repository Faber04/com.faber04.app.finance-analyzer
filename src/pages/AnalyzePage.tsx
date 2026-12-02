import React, { useMemo, useState } from 'react';
import { Button, EmptyState, ErrorState } from '@/components/common';
import { useAppStore } from '@/store';
import { RatiosDisplay, VerdictCard } from '@/components/modules/fundamental-analysis';
import {
  ScreenerInput,
  ScreenerComparisonTable,
  IScreenerResult,
} from '@/components/modules/screener';
import {
  TickerSearch,
  AnalysisSkeleton,
  FinancialsPanel,
  HistoryModal,
  HistoryPanel,
} from '@/components/modules/analyze';
import { toFullFinancials } from '@/components/modules/analyze/toFullFinancials';
import { getCompanyFinancials } from '@/services';
import { getMockData, isMockProvenance } from '@/data/mock';
import { calculateFinancialRatios, analyzeValueInvesting, DEFAULT_CRITERIA } from '@/utils/financial-calculations';
import { assessDataQuality, ANALYSIS_FIELD_LABEL_KEY, isHistoryEntrySufficient } from '@/utils/data-quality';
import { useTranslation } from '@/i18n';
import {
  ICompanyFinancials,
  FieldProvenance,
  IHistoricalMetrics,
  ISearchHistoryEntry,
} from '@/types';
import { AlertTriangle, CheckCircle2, Search, Layers, Play, RotateCcw, History, Pencil, Info } from 'lucide-react';

type AnalyzeTab = 'single' | 'compare' | 'history';

// PR7: home Analyze = hero "Carica dati" -> unico pannello dati editabili + criteri editabili -> "Analizza" on-demand
const emptyDraft = (): ICompanyFinancials => ({
  symbol: '',
  companyName: '',
  sector: '',
  industry: '',
  revenue: 0,
  netIncome: 0,
  totalAssets: 0,
  totalLiabilities: 0,
  shareholdersEquity: 0,
  longTermDebt: 0,
  currentAssets: 0,
  currentLiabilities: 0,
  inventory: 0,
  eps: 0,
  bookValuePerShare: 0,
  dividendPerShare: 0,
  currentPrice: 0,
  sharesOutstanding: 0,
  marketCap: 0,
  dcf: 0,
  currency: 'USD',
  reportDate: new Date().toISOString().split('T')[0],
});

export const AnalyzePage: React.FC = () => {
  const {
    currentAnalysis,
    currentRatios,
    currentScore,
    currentProvenance,
    currentHistory,
    isLoading,
    setAnalysis,
    analyzeDraft,
    setAnalyzeDraft,
    upsertSearchHistory,
    touchSearchHistory,
    saveSearchAnalysis,
    searchHistory,
  } = useAppStore();
  const { t, locale } = useTranslation();
  const [tab, setTab] = useState<AnalyzeTab>('single');
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  // PR11: modale "Inserisci da storico" e seed per "Apri in compare"
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [compareSeed, setCompareSeed] = useState<{ key: number; symbols: string[] }>({ key: 0, symbols: [] });

  // PR10: la bozza editabile vive nello store → i campi non si perdono uscendo da Analyze.
  // L'analisi parte solo su "Analizza".
  const draft = analyzeDraft?.financials ?? null;
  const draftProvenance = analyzeDraft?.provenance ?? null;

  // Stato del Compare mode (screener multi-azienda dentro Analyze)
  const [isScreenerLoading, setIsScreenerLoading] = useState(false);
  const [screenerResults, setScreenerResults] = useState<IScreenerResult[]>([]);
  const [screenerErrors, setScreenerErrors] = useState<string[]>([]);
  const [lastScreenerSymbols, setLastScreenerSymbols] = useState<string[]>([]);

  const hasVisibleAnalysis = Boolean(showResults && currentRatios && currentScore && currentAnalysis);
  const showAnalysisSkeleton = tab === 'single' && (isSearching || isLoading);

  // PR13: verifica dati in arrivo — campi necessari all'analisi quantitativa che mancano
  const quality = useMemo(
    () => (draft ? assessDataQuality(draft, draftProvenance) : null),
    [draft, draftProvenance]
  );
  const missingLabels = (fields: string[]) =>
    fields.map((f) => t(ANALYSIS_FIELD_LABEL_KEY[f] ?? f)).join(', ');

  // PR14: banner "dati demo" quando la bozza corrente arriva da un dataset mock pre-scaricato
  const isMockDraft = isMockProvenance(draftProvenance);
  const mockFetchedAt =
    searchHistory.find((e) => e.symbol === draft?.symbol)?.fetchedAt ?? draft?.reportDate;

  // PR13: un campo editato a mano passa a provenance 'manual' (non è più "mancante")
  const handleDraftChange = (patch: Partial<ICompanyFinancials>) => {
    if (!analyzeDraft) return;
    const manualPatch = Object.fromEntries(Object.keys(patch).map((k) => [k, 'manual'])) as FieldProvenance;
    setAnalyzeDraft({
      financials: { ...analyzeDraft.financials, ...patch },
      history: analyzeDraft.history,
      provenance: analyzeDraft.provenance ? { ...analyzeDraft.provenance, ...manualPatch } : analyzeDraft.provenance,
    });
  };

  const handleDataLoaded = (
    data: ICompanyFinancials,
    history: IHistoricalMetrics[],
    provenance: FieldProvenance,
    fromCache = false,
    fetchedAtOverride?: string // PR14: preserva fetchedAt del dato mock pre-scaricato
  ) => {
    setAnalyzeDraft({ financials: data, history, provenance });
    setShowResults(false);

    // PR10: storico — cache hit → solo touch (no refetch); fetch nuova → upsert con fetchedAt nuovo
    const existing = useAppStore.getState().searchHistory.find((e) => e.symbol === data.symbol);
    if (fromCache && existing) {
      touchSearchHistory(data.symbol);
      if (existing.analysis) {
        // analisi già fatta in precedenza → ripristina anche i risultati
        setAnalysis(existing.financials, existing.history, existing.provenance);
        setShowResults(true);
      }
      return;
    }
    const now = new Date().toISOString();
    upsertSearchHistory({
      symbol: data.symbol,
      companyName: data.companyName,
      sector: data.sector,
      searchedAt: existing?.searchedAt ?? now,
      lastViewedAt: now,
      fetchedAt: fetchedAtOverride ?? now,
      financials: data,
      history,
      provenance,
      analysis: existing?.analysis ?? null,
    });
  };

  const handleManualEntry = () => {
    setAnalyzeDraft({ financials: emptyDraft(), history: undefined, provenance: null });
    setShowResults(false);
  };

  const handleAnalyze = () => {
    if (!analyzeDraft) return;
    // criteri fissi Graham/Buffett (DEFAULT_CRITERIA di default in analyzeValueInvesting)
    setAnalysis(analyzeDraft.financials, analyzeDraft.history, analyzeDraft.provenance ?? undefined);
    saveSearchAnalysis(); // PR10: salva ratios+score nella voce di storico del simbolo
    setShowResults(true);
  };

  const handleNewSearch = () => {
    setAnalyzeDraft(null);
    setShowResults(false);
  };

  // PR11: apre una voce dello storico in Single — tutti i dati finanziari (e l'analisi, se fatta) da storico
  const handleOpenSingle = (entry: ISearchHistoryEntry) => {
    setHistoryModalOpen(false);
    setTab('single');
    touchSearchHistory(entry.symbol);
    setAnalyzeDraft({ financials: entry.financials, history: entry.history, provenance: entry.provenance ?? null });
    if (entry.analysis) {
      setAnalysis(entry.financials, entry.history, entry.provenance);
      setShowResults(true);
    } else {
      setShowResults(false);
    }
  };

  // PR11: "Apri in compare" — passa alla tab Compare con il simbolo pre-inserito (remount via key)
  const handleOpenCompare = (entry: ISearchHistoryEntry) => {
    setTab('compare');
    setCompareSeed((s) => ({ key: s.key + 1, symbols: [entry.symbol] }));
  };

  const handleScreenerRun = async (symbols: string[]) => {
    setIsScreenerLoading(true);
    setScreenerResults([]);
    setScreenerErrors([]);
    setLastScreenerSymbols(symbols);

    // PR12 variante: cache-first — simbolo in storico con dati sufficienti → NO chiamata FMP.
    // Il fetch parte solo se la voce manca o i dati non bastano per l'analisi;
    // l'unico refresh esplicito resta il pulsante "Aggiorna" nella modale storico.
    const findCached = (symbol: string) =>
      useAppStore.getState().searchHistory.find((e) => e.symbol === symbol.toUpperCase());

    const settled = await Promise.allSettled(
      symbols.map((symbol) => {
        const cached = findCached(symbol);
        // PR14: una voce mock in cache non basta — si prova comunque l'API per il dato
        // fresco; il mock resta il fallback se la chiamata fallisce
        if (cached && isHistoryEntrySufficient(cached) && !isMockProvenance(cached.provenance)) {
          return Promise.resolve({
            fromCache: true as const,
            financials: cached.financials,
            history: cached.history,
            provenance: cached.provenance,
            cachedAnalysis: cached.analysis ?? null,
          });
        }
        return getCompanyFinancials(symbol)
          .then((r) => ({ fromCache: false as const, ...r }))
          .catch((err) => {
            // PR14: fallback mock — simbolo nel set demo (AAPL, GOOGL, META, NVDA)
            const mock = cached ?? getMockData(symbol);
            if (!mock) throw err;
            if (cached) {
              return {
                fromCache: true as const,
                financials: cached.financials,
                history: cached.history,
                provenance: cached.provenance,
                cachedAnalysis: cached.analysis ?? null,
              };
            }
            return {
              fromCache: false as const,
              financials: mock.financials,
              history: mock.history ?? [],
              provenance: mock.provenance ?? {},
              fetchedAt: mock.fetchedAt,
            };
          });
      })
    );

    const nextResults: IScreenerResult[] = [];
    const nextErrors: string[] = [];

    settled.forEach((outcome, index) => {
      if (outcome.status === 'fulfilled') {
        const src = outcome.value;
        const financials = src.fromCache ? src.financials : toFullFinancials(src.financials);
        // PR13: provenance-aware — i campi mancanti vanno in N/A, non in 0 fittizi
        const ratios =
          src.fromCache && src.cachedAnalysis
            ? src.cachedAnalysis.ratios
            : calculateFinancialRatios(financials, src.provenance);
        const score =
          src.fromCache && src.cachedAnalysis
            ? src.cachedAnalysis.score
            : analyzeValueInvesting(financials, ratios, src.history, DEFAULT_CRITERIA, src.provenance);
        nextResults.push({ financials, ratios, score });
        // PR10: ogni simbolo del compare finisce in storico con la sua analysis
        const now = new Date().toISOString();
        const prev = findCached(financials.symbol);
        if (src.fromCache && prev) {
          // cache hit: preserva fetchedAt, aggiorna solo lastViewedAt e (se assente) l'analysis
          upsertSearchHistory({
            ...prev,
            lastViewedAt: now,
            analysis: prev.analysis ?? { ratios, score, analyzedAt: now },
          });
        } else {
          // PR14: preserva fetchedAt del dato mock pre-scaricato, se presente
          const mockFetchedAt = !src.fromCache && 'fetchedAt' in src ? src.fetchedAt : undefined;
          upsertSearchHistory({
            symbol: financials.symbol,
            companyName: financials.companyName,
            sector: financials.sector,
            searchedAt: prev?.searchedAt ?? now,
            lastViewedAt: now,
            fetchedAt: mockFetchedAt ?? now,
            financials,
            history: src.history,
            provenance: src.provenance,
            analysis: { ratios, score, analyzedAt: now },
          });
        }
      } else {
        const reason = outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason);
        nextErrors.push(`${symbols[index]}: ${reason}`);
      }
    });

    setScreenerResults(nextResults);
    setScreenerErrors(nextErrors);
    setIsScreenerLoading(false);
  };

  const handleScreenerReset = () => {
    setScreenerResults([]);
    setScreenerErrors([]);
  };

  // Ordine richiesto: Single - History - Compare
  const tabs: { id: AnalyzeTab; label: string; icon: typeof Search }[] = [
    { id: 'single', label: t('analyze.tabSingle'), icon: Search },
    { id: 'history', label: t('analyze.tabHistory'), icon: History },
    { id: 'compare', label: t('analyze.tabCompare'), icon: Layers },
  ];

  return (
    <div className="space-y-6">
      {/* Hero: carica i dati nel pannello (non analizza) */}
      <TickerSearch onDataLoaded={handleDataLoaded} onSearchingChange={setIsSearching} />

      {/* Tab Single | Compare */}
      {/* PR12 mobile: tab scrollabili orizzontalmente se strette */}
      {/* overflow-y-hidden: con overflow-x-auto il asse Y diventa auto e i tab (-mb-px, border-b-2)
          sporgendo di 1px facevano apparire la scrollbar verticale; no-scrollbar nasconde quella
          orizzontale, lo scroll resta tattile */}
      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 overflow-x-auto overflow-y-hidden no-scrollbar" role="tablist" aria-label={t('analyze.tabsLabel')}>
        {tabs.map((tabItem) => {
          const Icon = tabItem.icon;
          const isActive = tab === tabItem.id;
          return (
            <button
              key={tabItem.id}
              id={`analyze-tab-${tabItem.id}`}
              role="tab"
              aria-selected={isActive}
              aria-controls={`analyze-panel-${tabItem.id}`}
              onClick={() => setTab(tabItem.id)}
              type="button"
              className={`
                flex items-center gap-2 px-3 sm:px-4 py-2 -mb-px border-b-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0
                ${isActive
                  ? 'border-primary-600 text-primary-700 dark:text-primary-300'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 hover:border-gray-300 dark:hover:border-gray-600'}
              `}
            >
              <Icon className="w-4 h-4" />
              {tabItem.label}
            </button>
          );
        })}
      </div>

      {tab === 'single' && (
        <div role="tabpanel" id="analyze-panel-single" aria-labelledby="analyze-tab-single" className="space-y-6">
          {showAnalysisSkeleton && <AnalysisSkeleton />}

          {!showAnalysisSkeleton && !draft && (
            <EmptyState
              icon={Search}
              title={t('analyze.emptyTitle')}
              text={t('analyze.emptyText')}
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Button
                    onClick={handleManualEntry}
                    type="button"
                    variant="secondary"
                    icon={<Pencil className="w-4 h-4" />}
                    iconOnlyOnMobile
                  >
                    {t('analyze.manualEntry')}
                  </Button>
                  {/* PR11: "Inserisci da storico" vicino a "Inserisci a mano" */}
                  <Button
                    onClick={() => setHistoryModalOpen(true)}
                    type="button"
                    variant="secondary"
                    icon={<History className="w-4 h-4" />}
                    iconOnlyOnMobile
                  >
                    {t('analyze.fromHistory')}
                  </Button>
                </div>
              }
            />
          )}

          {!showAnalysisSkeleton && draft && (
            <>
              <FinancialsPanel
                value={draft}
                provenance={draftProvenance}
                onChange={handleDraftChange}
                criteria={DEFAULT_CRITERIA}
                onClearSearch={handleNewSearch}
              />
            </>
          )}

          {/* Risultati: occupano spazio solo quando visibili, così i pulsanti non lasciano buchi */}
          <div
            className="ui-anim-fade-slide"
            data-state={hasVisibleAnalysis && !showAnalysisSkeleton ? 'open' : 'closed'}
            hidden={!hasVisibleAnalysis || showAnalysisSkeleton}
          >
            {currentRatios && <RatiosDisplay ratios={currentRatios} />}
          </div>

          <div
            className="ui-anim-fade-slide"
            data-state={hasVisibleAnalysis && !showAnalysisSkeleton ? 'open' : 'closed'}
            style={{ transitionDelay: hasVisibleAnalysis ? '80ms' : '0ms' }}
            hidden={!hasVisibleAnalysis || showAnalysisSkeleton}
            aria-live="polite"
          >
            {currentScore && (
              <VerdictCard
                score={currentScore}
                history={currentHistory}
                reportDate={currentAnalysis?.reportDate}
                provenance={currentProvenance}
              />
            )}
          </div>

          {/* PR13: banner non bloccante se mancano dati necessari all'analisi quantitativa */}
          {quality && quality.missingCount > 0 && (
            <div
              className="flex items-start gap-2 rounded-lg border border-brand-amber/60 bg-brand-amber/10 px-4 py-3 text-sm dark:bg-brand-amber/20"
              role="alert"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-yellow-700 dark:text-brand-amber" />
              <p className="text-yellow-800 dark:text-brand-amber">
                {t('dataQuality.bannerText', { count: quality.missingCount, fields: missingLabels(quality.missing) })}
              </p>
            </div>
          )}

          {/* PR14: banner informativo (non bloccante) quando i dati mostrati sono demo pre-scaricati */}
          {isMockDraft && (
            <div
              className="flex items-start gap-2 rounded-lg border border-brand-teal/50 bg-brand-teal/10 px-4 py-3 text-sm dark:bg-brand-teal/20"
              role="status"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-600 dark:text-brand-teal" />
              <p className="text-primary-800 dark:text-brand-teal">
                {t('mock.banner', {
                  date: mockFetchedAt ? new Date(mockFetchedAt).toLocaleDateString(locale) : '—',
                })}
              </p>
            </div>
          )}

          {/* Azioni: sotto i pannelli prima dell'analisi, sotto la VerdictCard dopo l'analisi */}
          {draft && (
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={handleNewSearch}
                type="button"
                icon={<RotateCcw className="w-4 h-4" />}
                iconOnlyOnMobile
              >
                {t('form.newSearch')}
              </Button>
              <Button
                onClick={handleAnalyze}
                type="button"
                size="lg"
                icon={<Play className="w-4 h-4" />}
                iconOnlyOnMobile
              >
                {t('form.analyze')}
              </Button>
            </div>
          )}
        </div>
      )}

      {tab === 'compare' && (
        <div role="tabpanel" id="analyze-panel-compare" aria-labelledby="analyze-tab-compare">
          <ScreenerInput
            key={compareSeed.key}
            initialSymbols={compareSeed.symbols}
            onScreenerRun={handleScreenerRun}
            isLoading={isScreenerLoading}
          />

          {screenerErrors.length > 0 && (
            <ErrorState
              title={t('screener.errorTitle')}
              message={screenerErrors.join(' · ')}
              onRetry={() => handleScreenerRun(lastScreenerSymbols)}
              retryLabel={t('common.retry')}
              onClose={() => setScreenerErrors([])}
              closeLabel={t('common.close')}
            />
          )}

          {screenerResults.length > 0 && (
            <div className="ui-anim-fade-slide" data-state="open">
              <ScreenerComparisonTable results={screenerResults} />
              <div className="mt-4 flex justify-end">
                <Button
                  variant="secondary"
                  onClick={handleScreenerReset}
                  type="button"
                  icon={<CheckCircle2 className="w-4 h-4" />}
                  iconOnlyOnMobile
                >
                  {t('analyze.compareNew')}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PR11: terza tab "Storico" dopo "Compare (≤6)" */}
      {tab === 'history' && (
        <div role="tabpanel" id="analyze-panel-history" aria-labelledby="analyze-tab-history">
          <HistoryPanel onOpenSingle={handleOpenSingle} onOpenCompare={handleOpenCompare} />
        </div>
      )}

      {/* PR11: modale "Inserisci da storico" */}
      {historyModalOpen && (
        <HistoryModal onClose={() => setHistoryModalOpen(false)} onSelect={handleOpenSingle} />
      )}

    </div>
  );
};
