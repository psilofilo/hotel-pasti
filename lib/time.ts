export const TZ = 'Europe/Rome';

/** Data di oggi a Roma, formato YYYY-MM-DD */
export function romeToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
}
export function romeHour(): number {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
}
export function addDays(date: string, n: number): string {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function offsetMinutes(utcMs: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(utcMs));
  const g = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const asUtc = Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second'));
  return (asUtc - utcMs) / 60000;
}
/** Converte "data + ora locale di Roma" in ISO UTC (gestisce ora legale) */
export function romeToUtcIso(date: string, time: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const off = offsetMinutes(guess);
  let res = guess - off * 60000;
  const off2 = offsetMinutes(res);
  if (off2 !== off) res = guess - off2 * 60000;
  return new Date(res).toISOString();
}
/** "YYYY-MM-DDTHH:mm" in ora di Roma, per i campi datetime-local */
export function utcToRomeLocal(iso: string): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' })
    .format(new Date(iso)).replace(' ', 'T');
}
/** "YYYY-MM-DDTHH:mm" (ora di Roma) -> ISO UTC */
export function romeLocalToUtc(local: string): string {
  const [d, t] = local.split('T');
  return romeToUtcIso(d, t);
}
const LOCALES: Record<string, string> = { it: 'it-IT', en: 'en-GB', de: 'de-DE', fr: 'fr-FR' };
export function fmtDate(date: string, lang: string, opts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) {
  return new Date(date + 'T12:00:00Z').toLocaleDateString(LOCALES[lang] || 'it-IT', { ...opts, timeZone: 'UTC' });
}
export function fmtTime(iso: string, lang: string) {
  return new Date(iso).toLocaleTimeString(LOCALES[lang] || 'it-IT', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
}
/** Stato della finestra ordini */
export function windowState(opens: string, closes: string): 'upcoming' | 'open' | 'closed' {
  const n = Date.now();
  if (n < new Date(opens).getTime()) return 'upcoming';
  if (n > new Date(closes).getTime()) return 'closed';
  return 'open';
}
