#!/usr/bin/env node
/**
 * PR14 — Scarica i dati mock predefiniti da FMP e scrive src/data/mock/<SYMBOL>.json.
 *
 * Uso (una tantum, a mano — la chiave NON va committata):
 *   FMP_API_KEY=la-tua-key node scripts/fetch-mock-data.mjs
 *
 * I JSON generati sono committati e serviti staticamente dall'app come fallback
 * quando la chiamata FMP fallisce (offline / quota / key mancante) e come seed
 * iniziale dello storico ricerche. Rilancialo quando vuoi aggiornare i dati demo.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'src', 'data', 'mock');
const BASE_URL = 'https://financialmodelingprep.com/stable';

// Simboli del set mock (PR14) — devono corrispondere ai file in src/data/mock/
const SYMBOLS = ['AAPL', 'GOOGL', 'META', 'NVDA'];

const apiKey = process.env.FMP_API_KEY;
if (!apiKey) {
  console.error('ERROR: set FMP_API_KEY in the environment (never commit it):');
  console.error('  FMP_API_KEY=... node scripts/fetch-mock-data.mjs');
  process.exit(1);
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const toMillions = (v) => (isNum(v) ? v / 1e6 : undefined);
const normalizePct = (v) => (Math.abs(v) <= 1 ? v * 100 : v);

async function fetchEndpoint(endpoint) {
  const sep = endpoint.includes('?') ? '&' : '?';
  const res = await fetch(`${BASE_URL}${endpoint}${sep}apikey=${apiKey}`);
  if (!res.ok) throw new Error(`FMP ${res.status} on ${endpoint}`);
  return res.json();
}

async function fetchSymbol(sym) {
  const [profile, income, balance, metrics, quote] = await Promise.all([
    fetchEndpoint(`/profile?symbol=${sym}`),
    fetchEndpoint(`/income-statement?symbol=${sym}&limit=10`),
    fetchEndpoint(`/balance-sheet-statement?symbol=${sym}&limit=1`),
    fetchEndpoint(`/key-metrics?symbol=${sym}&limit=10`),
    fetchEndpoint(`/quote?symbol=${sym}`),
  ]);
  if (!profile.length || !quote.length) throw new Error(`ticker ${sym} not found`);

  const p = profile[0];
  const q = quote[0];
  const i = income[0] ?? {};
  const b = balance[0] ?? {};
  const m = metrics[0] ?? {};

  const sharesRaw = isNum(q.sharesOutstanding) && q.sharesOutstanding > 0
    ? q.sharesOutstanding
    : isNum(i.weightedAverageShsOutDil) ? i.weightedAverageShsOutDil : undefined;
  const marketCapRaw = isNum(q.marketCap) && q.marketCap > 0 ? q.marketCap
    : isNum(p.mktCap) && p.mktCap > 0 ? p.mktCap : undefined;
  const epsRaw = isNum(i.epsdiluted) && i.epsdiluted !== 0 ? i.epsdiluted : isNum(i.eps) ? i.eps : undefined;
  const bvpsRaw = isNum(m.bookValuePerShare) && m.bookValuePerShare !== 0 ? m.bookValuePerShare
    : isNum(b.totalStockholdersEquity) && isNum(sharesRaw) && sharesRaw > 0
      ? b.totalStockholdersEquity / sharesRaw : undefined;
  const divRaw = isNum(m.dividendPerShare) && m.dividendPerShare > 0 ? m.dividendPerShare
    : isNum(p.lastDiv) && p.lastDiv > 0 ? p.lastDiv : undefined;
  const ltdRaw = isNum(b.longTermDebt) && b.longTermDebt > 0 ? b.longTermDebt
    : isNum(b.totalDebt) && b.totalDebt > 0 ? b.totalDebt : undefined;

  // ROIC %: da key-metrics oppure derivato NOPAT / capitale investito (come fmp.ts)
  const kmRoic = isNum(m.roic) ? normalizePct(m.roic) : undefined;
  const taxRate = isNum(i.incomeBeforeTax) && i.incomeBeforeTax > 0 && isNum(i.incomeTaxExpense)
    ? Math.min(Math.max(i.incomeTaxExpense / i.incomeBeforeTax, 0), 1) : 0;
  const nopat = isNum(i.operatingIncome) ? i.operatingIncome * (1 - taxRate) : undefined;
  const investedCapital = isNum(b.totalDebt) && isNum(b.totalStockholdersEquity)
    ? b.totalDebt + b.totalStockholdersEquity
      - (isNum(b.cashAndCashEquivalents) ? b.cashAndCashEquivalents : 0)
      - (isNum(b.shortTermInvestments) ? b.shortTermInvestments : 0) : undefined;
  const roicRaw = kmRoic ?? (nopat !== undefined && investedCapital > 0 ? (nopat / investedCapital) * 100 : undefined);

  const financials = {
    symbol: sym,
    companyName: p.companyName || q.name,
    sector: p.sector,
    industry: p.industry,
    revenue: toMillions(i.revenue) ?? 0,
    netIncome: toMillions(i.netIncome) ?? 0,
    totalAssets: toMillions(b.totalAssets) ?? 0,
    totalLiabilities: toMillions(b.totalLiabilities) ?? 0,
    shareholdersEquity: toMillions(b.totalStockholdersEquity) ?? 0,
    longTermDebt: toMillions(ltdRaw) ?? 0,
    currentAssets: toMillions(b.totalCurrentAssets) ?? 0,
    currentLiabilities: toMillions(b.totalCurrentLiabilities) ?? 0,
    inventory: toMillions(b.inventories),
    eps: epsRaw ?? 0,
    bookValuePerShare: bvpsRaw ?? 0,
    dividendPerShare: divRaw,
    currentPrice: q.price || p.price,
    sharesOutstanding: toMillions(sharesRaw) ?? 0,
    marketCap: toMillions(marketCapRaw),
    dcf: isNum(p.dcf) ? p.dcf : undefined,
    roic: roicRaw,
    currency: p.currency || 'USD',
    reportDate: i.date ?? '',
  };

  // Storico 10y: match income-statement ↔ key-metrics per data (come fmp.ts)
  const metricsByDate = new Map(metrics.map((mm) => [mm.date, mm]));
  const history = income
    .map((ist) => {
      const km = metricsByDate.get(ist.date);
      return {
        date: ist.date,
        eps: isNum(ist.epsdiluted) ? ist.epsdiluted : isNum(ist.eps) ? ist.eps : null,
        roe: km && isNum(km.roe) ? normalizePct(km.roe) : null,
        revenue: toMillions(ist.revenue) ?? null,
        netIncome: toMillions(ist.netIncome) ?? null,
        dividendPerShare: km && isNum(km.dividendPerShare) ? km.dividendPerShare : null,
        bookValuePerShare: km && isNum(km.bookValuePerShare) ? km.bookValuePerShare : null,
      };
    })
    .sort((a, b2) => b2.date.localeCompare(a.date))
    .slice(0, 10);

  // Provenance: tutti i campi presenti sono 'mock'; assenti → 'missing'
  const provFields = ['symbol','companyName','currentPrice','currency','reportDate','sharesOutstanding','marketCap','eps','bookValuePerShare','dividendPerShare','longTermDebt','roic','revenue','netIncome','totalAssets','totalLiabilities','shareholdersEquity','currentAssets','currentLiabilities','inventory'];
  const provenance = {};
  for (const f of provFields) provenance[f] = financials[f] === undefined ? 'missing' : 'mock';
  provenance.dcf = financials.dcf === undefined ? 'missing' : 'mock';

  return {
    symbol: sym,
    fetchedAt: new Date().toISOString(),
    source: 'mock dataset pre-scaricato da FMP (scripts/fetch-mock-data.mjs)',
    financials,
    provenance,
    history,
  };
}

mkdirSync(OUT_DIR, { recursive: true });
for (const sym of SYMBOLS) {
  const data = await fetchSymbol(sym);
  const file = join(OUT_DIR, `${sym}.json`);
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  console.log(`OK ${sym} -> ${file} (reportDate ${data.financials.reportDate}, history ${data.history.length}y)`);
}
console.log('Done. Commit the updated JSON files; never commit the API key.');
