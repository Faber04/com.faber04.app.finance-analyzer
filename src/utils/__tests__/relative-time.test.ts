import { describe, expect, it } from 'vitest';
import { formatRelativeTime } from '@/utils/relative-time';

// now fissato: niente fake timers, la funzione accetta `now` come parametro
const NOW = new Date('2026-11-30T12:00:00Z').getTime();

describe('formatRelativeTime (PR11)', () => {
  it('giorni: 11 giorni resta in giorni (non "2 settimane")', () => {
    expect(formatRelativeTime('2026-11-19T12:00:00Z', 'it-IT', NOW)).toBe('11 giorni fa');
    expect(formatRelativeTime('2026-11-19T12:00:00Z', 'en-US', NOW)).toBe('11 days ago');
  });

  it('mesi e anni con numeric:auto', () => {
    expect(formatRelativeTime('2026-09-30T12:00:00Z', 'en-US', NOW)).toBe('2 months ago'); // 61 giorni
    expect(formatRelativeTime('2025-11-30T12:00:00Z', 'en-US', NOW)).toBe('last year'); // 365 giorni → 1 anno
    expect(formatRelativeTime('2024-11-30T12:00:00Z', 'it-IT', NOW)).toBe('2 anni fa');
  });

  it('ore, minuti e "now"', () => {
    expect(formatRelativeTime('2026-11-30T09:00:00Z', 'en-US', NOW)).toBe('3 hours ago');
    expect(formatRelativeTime('2026-11-30T11:30:00Z', 'en-US', NOW)).toBe('30 minutes ago');
    expect(formatRelativeTime('2026-11-30T12:00:00Z', 'en-US', NOW)).toBe('now');
  });

  it('~1 mese', () => {
    expect(formatRelativeTime('2026-10-30T12:00:00Z', 'en-US', NOW)).toBe('last month');
  });

  it('data invalida → stringa vuota', () => {
    expect(formatRelativeTime('not-a-date', 'en-US', NOW)).toBe('');
  });
});
