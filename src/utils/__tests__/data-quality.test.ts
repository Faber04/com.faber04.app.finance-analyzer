import { describe, expect, it } from 'vitest';
import {
  ANALYSIS_OPTIONAL_FIELDS,
  ANALYSIS_REQUIRED_FIELDS,
  assessDataQuality,
  isFieldMissing,
  isFieldUnavailable,
  isHistoryEntrySufficient,
  isZeroSuspect,
  unavailableAwareNumber,
} from '@/utils/data-quality';
import { ICompanyFinancials, FieldProvenance } from '@/types';

const base: ICompanyFinancials = {
  symbol: 'TEST',
  companyName: 'Test Corp',
  revenue: 1000,
  netIncome: 100,
  totalAssets: 2000,
  totalLiabilities: 800,
  shareholdersEquity: 1200,
  longTermDebt: 300,
  currentAssets: 600,
  currentLiabilities: 300,
  inventory: 100,
  eps: 5,
  bookValuePerShare: 20,
  dividendPerShare: 1,
  currentPrice: 40,
  sharesOutstanding: 20,
  marketCap: 800,
  dcf: 100,
  roic: 25,
  reportDate: '2026-12-31',
};

describe('isFieldMissing / isZeroSuspect (PR13)', () => {
  it('provenance missing → campo mancante anche se il valore è 0', () => {
    const prov: FieldProvenance = { netIncome: 'missing' };
    expect(isFieldMissing('netIncome', 0, prov)).toBe(true);
  });

  it('valore invalido (undefined/null/NaN/\'\') → mancante anche senza provenance', () => {
    expect(isFieldMissing('revenue', undefined, null)).toBe(true);
    expect(isFieldMissing('revenue', NaN, null)).toBe(true);
    expect(isFieldMissing('reportDate', '', null)).toBe(true);
    expect(isFieldMissing('revenue', 0, null)).toBe(false); // 0 senza provenance resta 0 (comp. storico)
  });

  it('zero sospetto solo con provenance api/derived, mai con manual o senza provenance', () => {
    expect(isZeroSuspect('revenue', 0, { revenue: 'api' })).toBe(true);
    expect(isZeroSuspect('revenue', 0, { revenue: 'derived' })).toBe(true);
    expect(isZeroSuspect('revenue', 0, { revenue: 'manual' })).toBe(false);
    expect(isZeroSuspect('revenue', 0, null)).toBe(false);
    expect(isZeroSuspect('revenue', 0, { revenue: 'missing' })).toBe(false); // è hard-missing, non zero-suspect
  });

  it('longTermDebt = 0 non è mai zero-sospetto (debito zero è legittimo)', () => {
    expect(isZeroSuspect('longTermDebt', 0, { longTermDebt: 'api' })).toBe(false);
  });

  it('isFieldUnavailable = missing OR zero-suspect', () => {
    expect(isFieldUnavailable('revenue', 0, { revenue: 'api' })).toBe(true);
    expect(isFieldUnavailable('netIncome', 0, { netIncome: 'missing' })).toBe(true);
    expect(isFieldUnavailable('revenue', 100, { revenue: 'api' })).toBe(false);
    expect(isFieldUnavailable('revenue', 0, { revenue: 'manual' })).toBe(false);
  });
});

describe('assessDataQuality (PR13)', () => {
  it('con dati completi (required + opzionali) e provenance api non segnala nulla', () => {
    const prov: FieldProvenance = Object.fromEntries(
      [...ANALYSIS_REQUIRED_FIELDS, ...ANALYSIS_OPTIONAL_FIELDS].map((f) => [f, 'api'])
    ) as FieldProvenance;
    const report = assessDataQuality(base, prov);
    expect(report.missing).toEqual([]);
    expect(report.zeroSuspect).toEqual([]);
    expect(report.missingCount).toBe(0);
    expect(report.optionalMissing).toEqual([]);
  });

  it('rileva i campi required marcati missing nella provenance (valore 0 fittizio ignorato)', () => {
    const prov: FieldProvenance = {
      revenue: 'api',
      netIncome: 'missing', // fmp.ts scrive 0 con provenance missing
      eps: 'missing',
      currentPrice: 'api',
    };
    const report = assessDataQuality({ ...base, netIncome: 0, eps: 0 }, prov);
    expect(report.missing).toContain('netIncome');
    expect(report.missing).toContain('eps');
    expect(report.missing).not.toContain('revenue');
    expect(report.missingCount).toBe(2);
  });

  it('rileva gli zero sospetti separati dai missing', () => {
    const prov: FieldProvenance = { revenue: 'api', netIncome: 'api' };
    const report = assessDataQuality({ ...base, revenue: 0 }, prov);
    expect(report.missing).toEqual([]);
    expect(report.zeroSuspect).toEqual(['revenue']);
  });

  it('senza provenance i campi required a 0 non sono segnalati (comp. storico)', () => {
    const report = assessDataQuality({ ...base, revenue: 0, netIncome: 0 }, null);
    expect(report.missing).toEqual([]);
    expect(report.zeroSuspect).toEqual([]);
  });

  it('un campo manual a 0 non è né missing né zero-suspect', () => {
    const prov: FieldProvenance = { revenue: 'manual' };
    const report = assessDataQuality({ ...base, revenue: 0 }, prov);
    expect(report.missing).toEqual([]);
    expect(report.zeroSuspect).toEqual([]);
  });
});

describe('unavailableAwareNumber (PR13)', () => {
  it('torna null sui campi non disponibili, numero altrimenti', () => {
    const prov: FieldProvenance = { netIncome: 'missing', revenue: 'api' };
    const num = unavailableAwareNumber({ ...base, netIncome: 0, revenue: 0 }, prov);
    expect(num('netIncome')).toBeNull(); // missing
    expect(num('revenue')).toBeNull(); // zero sospetto (api + 0)
    expect(num('eps')).toBe(5); // non marcato → resta 5
  });

  it('senza provenance il comportamento resta quello storico (0 resta 0)', () => {
    const num = unavailableAwareNumber({ ...base, revenue: 0 }, null);
    expect(num('revenue')).toBe(0);
  });
});

describe('assessDataQuality — campi opzionali (dcf, dividendPerShare visibili come warning)', () => {
  it('dcf e dividendPerShare missing vanno in optionalMissing, non in missing/missingCount', () => {
    const prov: FieldProvenance = { dcf: 'missing', dividendPerShare: 'missing' };
    const report = assessDataQuality({ ...base, dcf: undefined, dividendPerShare: undefined }, prov);
    expect(report.missing).toEqual([]);
    expect(report.missingCount).toBe(0);
    expect(report.optionalMissing).toContain('dcf');
    expect(report.optionalMissing).toContain('dividendPerShare');
  });

  it('dcf = 0 da API è zero-sospetto (DCF 0 insensato) → optionalMissing; dividendo 0 manual no', () => {
    const report = assessDataQuality(
      { ...base, dcf: 0, dividendPerShare: 0 },
      { dcf: 'api', dividendPerShare: 'manual' }
    );
    expect(report.optionalMissing).toContain('dcf');
    expect(report.optionalMissing).not.toContain('dividendPerShare');
  });
});

describe('isHistoryEntrySufficient (PR12 variante: screener cache-first, no nuove chiamate API)', () => {
  it('voce con tutti i required presenti → sufficiente', () => {
    expect(isHistoryEntrySufficient({ financials: base, provenance: undefined })).toBe(true);
  });

  it('required hard-missing (provenance missing) → non sufficiente → rifetch', () => {
    const prov: FieldProvenance = { netIncome: 'missing' };
    expect(isHistoryEntrySufficient({ financials: { ...base, netIncome: 0 }, provenance: prov })).toBe(false);
  });

  it('required zero-sospetto (api + 0) → non sufficiente → rifetch', () => {
    expect(isHistoryEntrySufficient({ financials: { ...base, revenue: 0 }, provenance: { revenue: 'api' } })).toBe(false);
  });

  it('campi opzionali mancanti (dcf, dividendo) NON bloccano: vanno in N/A', () => {
    const prov: FieldProvenance = { dcf: 'missing', dividendPerShare: 'missing' };
    expect(
      isHistoryEntrySufficient({ financials: { ...base, dcf: undefined, dividendPerShare: undefined }, provenance: prov })
    ).toBe(true);
  });
});
