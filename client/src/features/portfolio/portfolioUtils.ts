import type { Holding, HoldingType, Snapshot } from '../../types/types';

export const typeLabels: Record<HoldingType, string> = {
  MUTUAL_FUNDS: 'Mutual funds',
  STOCKS: 'Stocks',
  PPF: 'PPF',
  EPF: 'EPF',
  NPS: 'NPS',
  GOLD: 'Gold',
  BONDS: 'Bonds',
  BANK: 'Bank',
  CASH: 'Cash',
  OTHER: 'Other',
};

export const typeDescriptions: Record<HoldingType, string> = {
  MUTUAL_FUNDS: 'Mutual fund portfolio',
  STOCKS: 'Shares and ETFs in demat',
  PPF: 'Public Provident Fund',
  EPF: 'Employees’ Provident Fund',
  NPS: 'National Pension System',
  GOLD: 'Physical gold',
  BONDS: 'Government bonds',
  BANK: 'Savings account',
  CASH: 'Cash in hand',
  OTHER: 'Other holding',
};

export const holdingTypes = Object.keys(typeLabels) as HoldingType[];

const parseMonth = (month: string) => new Date(`${month}-01T00:00:00`);

export const monthName = (month: string) =>
  new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(parseMonth(month));

export const shortMonth = (month: string) =>
  new Intl.DateTimeFormat('en-IN', { month: 'short', year: '2-digit' }).format(parseMonth(month));

export const monthIndex = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;

export const currentMonth = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' }).format(new Date());

export const totalOf = (s: Snapshot) => Object.values(s.values).reduce((sum, v) => sum + v, 0);

export const pctChange = (now: number, before: number | undefined) =>
  before === undefined || before === 0 ? null : ((now - before) / before) * 100;

export function yearAgo(snapshots: Snapshot[]) {
  const latest = snapshots.at(-1);
  if (!latest) return undefined;
  const target = monthIndex(latest.month) - 12;
  return [...snapshots].reverse().find((s) => monthIndex(s.month) <= target) ?? snapshots[0];
}

export function previousFor(snapshots: Snapshot[], month: string) {
  return [...snapshots].reverse().find((s) => s.month < month);
}

export type HoldingRow = { holding: Holding; amount: number; share: number; change: number | null };

export function holdingRows(holdings: Holding[], latest: Snapshot, previous: Snapshot | undefined): HoldingRow[] {
  const total = totalOf(latest);
  return holdings
    .filter((h) => latest.values[h.id] !== undefined && (latest.values[h.id] > 0 || !h.archived))
    .map((holding) => {
      const amount = latest.values[holding.id];
      return {
        holding,
        amount,
        share: total ? amount / total : 0,
        change: pctChange(amount, previous?.values[holding.id]),
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

export function allocationByType(rows: HoldingRow[]) {
  const byType = new Map<HoldingType, number>();
  for (const r of rows) byType.set(r.holding.type, (byType.get(r.holding.type) ?? 0) + r.amount);
  const total = rows.reduce((s, r) => s + r.amount, 0);
  return [...byType.entries()]
    .map(([type, amount]) => ({ key: type, label: typeLabels[type], total: amount, share: total ? amount / total : 0 }))
    .filter((s) => s.total > 0)
    .sort((a, b) => b.total - a.total);
}

export const formatPct = (pct: number) => `${pct > 0 ? '+' : pct < 0 ? '−' : ''}${Math.abs(pct).toFixed(Math.abs(pct) >= 100 ? 0 : 1)}%`;
