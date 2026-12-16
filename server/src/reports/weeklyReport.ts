import { cardsOverview } from '../controllers/cards.controller';
import { prisma } from '../utils/prisma';
import { addDays, dateValue, formatWeekday, todayInIndia } from './dates';

const METHOD_LABELS: Record<string, string> = {
  CASH: 'Cash',
  UPI: 'UPI',
  CARD: 'Card',
  NETBANKING: 'Net banking',
};

export type ReportExpense = {
  id: string;
  date: string;
  item: string;
  paidTo: string;
  description: string | null;
  amount: number;
  category: string;
  payment: string;
};

export type CardStatus = {
  name: string;
  limit: number;
  cycleSpent: number;
  limitUsed: number;
  billOn: string | null;
  lastBill: { amount: number; dueDate: string; status: 'paid' | 'due' | 'overdue' | 'closed' | 'empty' } | null;
};

export type Slice = { label: string; total: number; share: number };

export type WeeklyReport = {
  user: { name: string; email: string };
  start: string;
  end: string;
  total: number;
  count: number;
  previousTotal: number;
  changePct: number | null;
  dailyAverage: number;
  daysElapsed: number;
  days: { date: string; label: string; total: number }[];
  busiestDay: { date: string; total: number } | null;
  byCategory: Slice[];
  byPayment: Slice[];
  changes: { label: string; thisWeek: number; lastWeek: number; diff: number }[];
  top: ReportExpense[];
  expenses: ReportExpense[];
  monthToDate: { month: string; total: number };
  friendsOwe: number;
  cards: CardStatus[];
};

function toSlices(map: Map<string, number>): Slice[] {
  const sum = [...map.values()].reduce((s, v) => s + v, 0);
  return [...map.entries()]
    .map(([label, total]) => ({ label, total, share: sum ? total / sum : 0 }))
    .sort((a, b) => b.total - a.total);
}

const bump = (map: Map<string, number>, key: string, amount: number) =>
  map.set(key, (map.get(key) ?? 0) + amount);

export async function buildWeeklyReport(
  userId: string,
  weekStart: string,
  today: string = todayInIndia(),
): Promise<WeeklyReport> {
  const end = addDays(weekStart, 6);
  const prevStart = addDays(weekStart, -7);
  const monthStart = `${end.slice(0, 7)}-01`;
  const from = prevStart < monthStart ? prevStart : monthStart;

  const [user, rows, owed, cards] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { name: true, email: true },
    }),
    prisma.expense.findMany({
      where: { userId, amount: { gt: 0 }, date: { gte: dateValue(from), lte: dateValue(end) } },
      include: {
        category: { select: { name: true } },
        card: { select: { name: true } },
      },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.expenseShare.aggregate({
      where: { settledAt: null, friend: { userId } },
      _sum: { amount: true },
    }),
    cardsOverview(userId, today),
  ]);

  const expenses: ReportExpense[] = rows.map((r) => ({
    id: r.id,
    date: r.date.toISOString().slice(0, 10),
    item: r.item,
    paidTo: r.paidTo,
    description: r.description,
    amount: Number(r.amount),
    category: r.category.name,
    payment: r.paymentMethod
      ? r.paymentMethod === 'CARD' && r.card
        ? `Card · ${r.card.name}`
        : METHOD_LABELS[r.paymentMethod]
      : 'Not set',
  }));

  const inWeek = expenses.filter((e) => e.date >= weekStart && e.date <= end);
  const prevWeek = expenses.filter((e) => e.date >= prevStart && e.date < weekStart);

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekStart, i);
    return { date, label: formatWeekday(date), total: 0 };
  });

  const categories = new Map<string, number>();
  const payments = new Map<string, number>();
  for (const e of inWeek) {
    days.find((d) => d.date === e.date)!.total += e.amount;
    bump(categories, e.category, e.amount);
    bump(payments, e.payment, e.amount);
  }

  const prevCategories = new Map<string, number>();
  for (const e of prevWeek) bump(prevCategories, e.category, e.amount);

  const total = inWeek.reduce((s, e) => s + e.amount, 0);
  const previousTotal = prevWeek.reduce((s, e) => s + e.amount, 0);
  const daysElapsed = today > end ? 7 : today < weekStart ? 0 : days.findIndex((d) => d.date === today) + 1;
  const busiest = days.reduce((b, d) => (d.total > b.total ? d : b));

  const changes = [...new Set([...categories.keys(), ...prevCategories.keys()])]
    .map((label) => {
      const thisWeek = categories.get(label) ?? 0;
      const lastWeek = prevCategories.get(label) ?? 0;
      return { label, thisWeek, lastWeek, diff: thisWeek - lastWeek };
    })
    .filter((c) => Math.abs(c.diff) >= 1)
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
    .slice(0, 5);

  const monthName = new Intl.DateTimeFormat('en-IN', { month: 'long', timeZone: 'UTC' }).format(
    dateValue(end),
  );

  return {
    user,
    start: weekStart,
    end,
    total,
    count: inWeek.length,
    previousTotal,
    changePct: previousTotal ? ((total - previousTotal) / previousTotal) * 100 : null,
    dailyAverage: daysElapsed ? total / daysElapsed : 0,
    daysElapsed,
    days,
    busiestDay: total ? { date: busiest.date, total: busiest.total } : null,
    byCategory: toSlices(categories),
    byPayment: toSlices(payments),
    changes,
    top: [...inWeek].sort((a, b) => b.amount - a.amount).slice(0, 5),
    expenses: inWeek,
    monthToDate: {
      month: monthName,
      total: expenses
        .filter((e) => e.date >= monthStart && e.date <= end)
        .reduce((s, e) => s + e.amount, 0),
    },
    friendsOwe: Number(owed._sum.amount ?? 0),
    cards: cards.map(({ card, current, lastBill }) => ({
      name: card.name,
      limit: card.creditLimit,
      cycleSpent: current?.spent ?? 0,
      limitUsed: card.creditLimit > 0 ? (current?.spent ?? 0) / card.creditLimit : 0,
      billOn: current?.statementDate ?? null,
      lastBill: lastBill && {
        amount: lastBill.spent,
        dueDate: lastBill.dueDate,
        status: lastBill.status as NonNullable<CardStatus['lastBill']>['status'],
      },
    })),
  };
}

export const BILL_STATUS: Record<NonNullable<CardStatus['lastBill']>['status'], string> = {
  paid: 'Paid',
  due: 'Unpaid',
  overdue: 'Overdue',
  closed: 'Not billed yet',
  empty: 'Nothing to pay',
};
