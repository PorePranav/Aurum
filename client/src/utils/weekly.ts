import type { Expense } from '../types/types';
import { toDateOnly } from './dates';
import { countsAsSpending, paymentKey, paymentLabel, toSlices, type Slice } from './insights';

export type DayPoint = { key: string; label: string; total: number };

export type CategoryChange = {
  key: string;
  label: string;
  thisWeek: number;
  lastWeek: number;
  diff: number;
};

export type WeekReport = {
  start: string;
  end: string;
  total: number;
  count: number;
  previousTotal: number;
  changePct: number | null;
  dailyAverage: number;
  daysElapsed: number;
  days: DayPoint[];
  busiestDay: DayPoint | null;
  byCategory: Slice[];
  byPayment: Slice[];
  changes: CategoryChange[];
  top: Expense[];
};

export function startOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return d;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function formatWeekRange(start: Date): string {
  const end = addDays(start, 6);
  const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric' });
  const full = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const dayMonth = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });

  if (start.getFullYear() !== end.getFullYear())
    return `${full.format(start)} – ${full.format(end)}`;
  if (start.getMonth() !== end.getMonth())
    return `${dayMonth.format(start)} – ${full.format(end)}`;
  return `${day.format(start)}–${full.format(end)}`;
}

const weekdayLabel = new Intl.DateTimeFormat('en-IN', { weekday: 'short' });

export function computeWeekReport(
  expenses: Expense[],
  weekStart: Date,
  now: Date = new Date(),
): WeekReport {
  const start = toDateOnly(weekStart);
  const end = toDateOnly(addDays(weekStart, 6));
  const prevStart = toDateOnly(addDays(weekStart, -7));
  const prevEnd = toDateOnly(addDays(weekStart, -1));

  const days: DayPoint[] = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i);
    return { key: toDateOnly(d), label: weekdayLabel.format(d), total: 0 };
  });
  const dayIndex = new Map(days.map((d, i) => [d.key, i]));

  const categories = new Map<string, { label: string; total: number }>();
  const prevCategories = new Map<string, { label: string; total: number }>();
  const payments = new Map<string, { label: string; total: number }>();
  const inWeek: Expense[] = [];
  let previousTotal = 0;

  const add = (
    map: Map<string, { label: string; total: number }>,
    key: string,
    label: string,
    amount: number,
  ) => {
    const entry = map.get(key) ?? { label, total: 0 };
    entry.total += amount;
    map.set(key, entry);
  };

  for (const expense of expenses) {
    if (!countsAsSpending(expense)) continue;

    const date = expense.date.slice(0, 10);
    const amount = Number(expense.amount);

    if (date >= prevStart && date <= prevEnd) {
      previousTotal += amount;
      add(prevCategories, expense.category.id, expense.category.name, amount);
      continue;
    }

    if (date < start || date > end) continue;

    inWeek.push(expense);
    days[dayIndex.get(date)!].total += amount;
    add(categories, expense.category.id, expense.category.name, amount);
    add(payments, paymentKey(expense), paymentLabel(expense), amount);
  }

  const total = days.reduce((s, d) => s + d.total, 0);

  const today = toDateOnly(now);
  const daysElapsed =
    today > end ? 7 : today < start ? 0 : (dayIndex.get(today) ?? 0) + 1;

  const busiestDay = total
    ? days.reduce((best, d) => (d.total > best.total ? d : best))
    : null;

  const changeKeys = new Set([...categories.keys(), ...prevCategories.keys()]);
  const changes: CategoryChange[] = [...changeKeys]
    .map((key) => {
      const thisWeek = categories.get(key)?.total ?? 0;
      const lastWeek = prevCategories.get(key)?.total ?? 0;
      const label = (categories.get(key) ?? prevCategories.get(key))!.label;
      return { key, label, thisWeek, lastWeek, diff: thisWeek - lastWeek };
    })
    .filter((c) => Math.abs(c.diff) >= 1)
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
    .slice(0, 4);

  const top = [...inWeek]
    .sort((a, b) => Number(b.amount) - Number(a.amount))
    .slice(0, 5);

  return {
    start,
    end,
    total,
    count: inWeek.length,
    previousTotal,
    changePct: previousTotal ? ((total - previousTotal) / previousTotal) * 100 : null,
    dailyAverage: daysElapsed ? total / daysElapsed : 0,
    daysElapsed,
    days,
    busiestDay,
    byCategory: toSlices(categories),
    byPayment: toSlices(payments),
    changes,
    top,
  };
}

