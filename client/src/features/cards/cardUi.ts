import type { CardConfig, CycleSummary, RewardEntry } from '../../types/types';
import { formatDate } from '../../utils/dates';

export const inputClass = `
  w-full rounded-2xl border border-border bg-elevated px-4 py-3 text-primary
  outline-none transition-all placeholder:text-muted focus:border-accent disabled:opacity-60
`;

export const smallInputClass = `
  w-full rounded-xl border border-border bg-elevated px-3 py-2 text-sm text-primary
  outline-none transition-all placeholder:text-muted focus:border-accent
`;

export const ghostButton =
  'rounded-xl border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent/40 hover:text-primary disabled:opacity-60 sm:text-sm';

export const primaryButton =
  'rounded-xl bg-accent px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60';

const shortDate = (d: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(`${d}T00:00:00`));

export const formatRange = (start: string, end: string) =>
  start.slice(0, 4) === end.slice(0, 4) ? `${shortDate(start)} – ${formatDate(end)}` : `${formatDate(start)} – ${formatDate(end)}`;

export { shortDate };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function statusOf(c: CycleSummary): { text: string; tone: 'muted' | 'success' | 'warning' | 'danger' | 'accent' } {
  switch (c.status) {
    case 'open':
      return { text: c.daysLeft <= 0 ? 'Bill generates today' : `Bill in ${plural(c.daysLeft, 'day')}`, tone: 'accent' };
    case 'closed':
      return { text: `Bill on ${shortDate(c.statementDate)}`, tone: 'muted' };
    case 'paid':
      return { text: 'Paid', tone: 'success' };
    case 'empty':
      return { text: 'Nothing to pay', tone: 'muted' };
    case 'overdue':
      return { text: `Overdue by ${plural(-c.daysLeft, 'day')}`, tone: 'danger' };
    default:
      return {
        text: c.daysLeft === 0 ? 'Due today' : `Due in ${plural(c.daysLeft, 'day')}`,
        tone: c.daysLeft <= 3 ? 'warning' : 'accent',
      };
  }
}

export const toneClass = {
  muted: 'text-muted border-border',
  success: 'text-success border-success/40',
  warning: 'text-warning border-warning/40',
  danger: 'text-danger border-danger/50',
  accent: 'text-accent border-accent/40',
} as const;

export const cardTotal = (card: CardConfig, entries: RewardEntry[]) =>
  entries[0] ? entries[0].value + (card.rewardType === 'POINTS' ? (entries[0].redeemed ?? 0) : 0) : 0;
