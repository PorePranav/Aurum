export const REPORT_TIME_ZONE = 'Asia/Kolkata';

export function todayInIndia(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: REPORT_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

const toUtc = (date: string) => new Date(`${date}T00:00:00.000Z`);
const fromUtc = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(date: string, days: number): string {
  const d = toUtc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return fromUtc(d);
}

export function startOfWeek(date: string): string {
  const offset = (toUtc(date).getUTCDay() + 6) % 7;
  return addDays(date, -offset);
}

export function lastCompleteWeek(today: string): string {
  return addDays(startOfWeek(today), -7);
}

export const dateValue = toUtc;

const fmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', ...opts });

export const formatDay = (date: string) =>
  fmt({ day: 'numeric', month: 'short' }).format(toUtc(date));

export const formatWeekday = (date: string) =>
  fmt({ weekday: 'short' }).format(toUtc(date));

export const formatLongDate = (date: string) =>
  fmt({ weekday: 'long', day: 'numeric', month: 'short' }).format(toUtc(date));

export function formatWeekRange(start: string): string {
  const end = addDays(start, 6);
  const full = fmt({ day: 'numeric', month: 'short', year: 'numeric' });
  if (start.slice(0, 4) !== end.slice(0, 4))
    return `${full.format(toUtc(start))} – ${full.format(toUtc(end))}`;
  if (start.slice(0, 7) !== end.slice(0, 7))
    return `${formatDay(start)} – ${full.format(toUtc(end))}`;
  return `${Number(start.slice(8, 10))}–${full.format(toUtc(end))}`;
}

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const inrExact = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export const formatInr = (amount: number) => inr.format(amount);
export const formatInrExact = (amount: number) => inrExact.format(amount);
