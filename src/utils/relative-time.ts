/**
 * Tempo relativo i18n (PR11): "11 days ago" / "11 giorni fa" / "last year" / "l'anno scorso".
 * Usa Intl.RelativeTimeFormat con numeric: 'auto' — niente librerie esterne.
 */
export function formatRelativeTime(isoDate: string, locale: string, now: number = Date.now()): string {
  const time = new Date(isoDate).getTime();
  if (isNaN(time)) return '';

  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  // niente settimane: si resta in giorni fino a 30 (così 11 giorni → "11 giorni fa", non "2 settimane fa")
  const divisions: { amount: number; unit: Intl.RelativeTimeFormatUnit }[] = [
    { amount: 60, unit: 'second' },
    { amount: 60, unit: 'minute' },
    { amount: 24, unit: 'hour' },
    { amount: 30, unit: 'day' },
    { amount: 12, unit: 'month' },
    { amount: Number.POSITIVE_INFINITY, unit: 'year' },
  ];

  let duration = Math.round((time - now) / 1000); // negativo = nel passato
  for (const d of divisions) {
    if (Math.abs(duration) < d.amount) {
      return rtf.format(Math.round(duration), d.unit);
    }
    duration /= d.amount;
  }
  return rtf.format(Math.round(duration), 'year');
}
