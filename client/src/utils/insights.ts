import type { Expense, PaymentMethod } from '../types/types';
import { toDateOnly } from './dates';

export type Slice = { key: string; label: string; total: number; share: number };
export type MonthPoint = { key: string; label: string; total: number };

export type Insights = {
  thisMonthTotal: number;
  thisMonthCount: number;
  lastMonthSamePeriodTotal: number;
  lastMonthTotal: number;
  changePct: number | null;
  dailyAverage: number;
  projectedTotal: number;
  todayTotal: number;
  last7DaysTotal: number;
  byCategory: Slice[];
  byPaymentMethod: Slice[];
  months: MonthPoint[];
  largest: Expense | null;
  topPayee: { name: string; total: number; count: number } | null;
};

const METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Cash',
  UPI: 'UPI',
  CARD: 'Card',
  NETBANKING: 'Net banking',
};

export function paymentLabel(expense: Pick<Expense, 'paymentMethod' | 'card'>): string {
  if (!expense.paymentMethod) return 'Not set';
  if (expense.paymentMethod === 'CARD' && expense.card)
    return `Card · ${expense.card.name}`;
  return METHOD_LABELS[expense.paymentMethod];
}

export function paymentKey(expense: Pick<Expense, 'paymentMethod' | 'card'>): string {
  if (expense.paymentMethod === 'CARD' && expense.card) return `CARD:${expense.card.id}`;
  return expense.paymentMethod ?? 'UNKNOWN';
}

export function methodLabel(method: PaymentMethod): string {
  return METHOD_LABELS[method];
}

export const countsAsSpending = (expense: Pick<Expense, 'amount'>): boolean =>
  Number(expense.amount) > 0;

const monthKey = (d: Date) => toDateOnly(d).slice(0, 7);

const monthLabel = (d: Date) =>
  new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(d);

const daysInMonth = (year: number, monthIndex: number) =>
  new Date(year, monthIndex + 1, 0).getDate();

export function toSlices(map: Map<string, { label: string; total: number }>): Slice[] {
  const sum = [...map.values()].reduce((s, v) => s + v.total, 0);

  return [...map.entries()]
    .map(([key, { label, total }]) => ({
      key,
      label,
      total,
      share: sum ? total / sum : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export function computeInsights(
  expenses: Expense[],
  now: Date = new Date(),
  monthsBack = 6,
): Insights {
  const today = toDateOnly(now);
  const dayOfMonth = now.getDate();
  const thisMonth = today.slice(0, 7);

  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonth = monthKey(lastMonthDate);
  const lastMonthCutoff = Math.min(
    dayOfMonth,
    daysInMonth(lastMonthDate.getFullYear(), lastMonthDate.getMonth()),
  );

  const thirtyDaysAgo = toDateOnly(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29),
  );
  const recentAmounts: number[] = [];

  const sevenDaysAgo = toDateOnly(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6),
  );

  const months: MonthPoint[] = [];
  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ key: monthKey(d), label: monthLabel(d), total: 0 });
  }
  const monthIndex = new Map(months.map((m, i) => [m.key, i]));

  const categories = new Map<string, { label: string; total: number }>();
  const payments = new Map<string, { label: string; total: number }>();
  const payees = new Map<string, { name: string; total: number; count: number }>();

  let thisMonthTotal = 0;
  let thisMonthCount = 0;
  let lastMonthTotal = 0;
  let lastMonthSamePeriodTotal = 0;
  let todayTotal = 0;
  let last7DaysTotal = 0;
  let largest: Expense | null = null;

  for (const expense of expenses) {
    if (!countsAsSpending(expense)) continue;

    const date = expense.date.slice(0, 10);
    const month = date.slice(0, 7);
    const amount = Number(expense.amount);

    const mi = monthIndex.get(month);
    if (mi !== undefined) months[mi].total += amount;

    if (date === today) todayTotal += amount;
    if (date >= sevenDaysAgo && date <= today) last7DaysTotal += amount;
    if (date >= thirtyDaysAgo && date <= today) recentAmounts.push(amount);

    if (month === lastMonth) {
      lastMonthTotal += amount;
      if (Number(date.slice(8, 10)) <= lastMonthCutoff)
        lastMonthSamePeriodTotal += amount;
    }

    if (month !== thisMonth) continue;

    thisMonthTotal += amount;
    thisMonthCount += 1;

    const cat = categories.get(expense.category.id) ?? {
      label: expense.category.name,
      total: 0,
    };
    cat.total += amount;
    categories.set(expense.category.id, cat);

    const payKey = paymentKey(expense);
    const pay = payments.get(payKey) ?? {
      label: paymentLabel(expense),
      total: 0,
    };
    pay.total += amount;
    payments.set(payKey, pay);

    const payeeKey = expense.paidTo.trim().toLowerCase();
    const payee = payees.get(payeeKey) ?? {
      name: expense.paidTo.trim(),
      total: 0,
      count: 0,
    };
    payee.total += amount;
    payee.count += 1;
    payees.set(payeeKey, payee);

    if (!largest || amount > Number(largest.amount)) largest = expense;
  }

  const sorted = [...recentAmounts].sort((a, b) => a - b);
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
  const everyday = sorted.filter((a) => a <= median * 10);
  const dailyAverage = everyday.reduce((s, a) => s + a, 0) / 30;
  const daysLeft = daysInMonth(now.getFullYear(), now.getMonth()) - dayOfMonth;
  const projectedTotal = thisMonthTotal + dailyAverage * daysLeft;

  const changePct = lastMonthSamePeriodTotal
    ? ((thisMonthTotal - lastMonthSamePeriodTotal) / lastMonthSamePeriodTotal) *
      100
    : null;

  const topPayee =
    [...payees.values()].sort((a, b) => b.total - a.total)[0] ?? null;

  return {
    thisMonthTotal,
    thisMonthCount,
    lastMonthSamePeriodTotal,
    lastMonthTotal,
    changePct,
    dailyAverage,
    projectedTotal,
    todayTotal,
    last7DaysTotal,
    byCategory: toSlices(categories),
    byPaymentMethod: toSlices(payments),
    months,
    largest,
    topPayee,
  };
}

export function lastMonthName(now: Date = new Date()): string {
  return monthLabel(new Date(now.getFullYear(), now.getMonth() - 1, 1));
}
