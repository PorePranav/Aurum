import { prisma } from '../utils/prisma';
import { todayInIndia } from '../reports/dates';
import { cyclesBetween, type Cycle, type CycleSettings } from './cycles';

export type CardConfig = CycleSettings & {
  id: string;
  name: string;
  creditLimit: number;
  rewardType: 'CASHBACK' | 'POINTS';
};

export type CycleSummary = Cycle & {
  spent: number;
  trackedSpent: number;
  actualAmount: number | null;
  count: number;
  paidAt: string | null;
  status: 'open' | 'closed' | 'paid' | 'due' | 'overdue' | 'empty';
  daysLeft: number;
  expenses: { id: string; item: string; paidTo: string; date: string; charged: number }[];
};

const round2 = (n: number) => Math.round(n * 100) / 100;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);

export async function loadCards(): Promise<CardConfig[]> {
  const cards = await prisma.paymentCard.findMany({ orderBy: { name: 'asc' } });
  return cards.map((c) => ({
    id: c.id,
    name: c.name,
    statementDay: c.statementDay,
    cycleEndDay: c.cycleEndDay,
    dueDays: c.dueDays,
    creditLimit: Number(c.creditLimit),
    rewardType: c.rewardType,
  }));
}

export async function cardHistory(userId: string, card: CardConfig, today = todayInIndia()) {
  const [expenses, statements] = await Promise.all([
    prisma.expense.findMany({
      where: { userId, cardId: card.id },
      select: { id: true, item: true, paidTo: true, date: true, amount: true, totalAmount: true },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.cardStatement.findMany({ where: { userId, cardId: card.id } }),
  ]);

  const saved = new Map(
    statements.map((s) => [
      iso(s.cycleEnd),
      { paidAt: s.paidAt?.toISOString() ?? null, actualAmount: s.actualAmount === null ? null : Number(s.actualAmount) },
    ]),
  );
  const dates = [...expenses.map((e) => iso(e.date)), ...saved.keys(), today].sort();
  const cycles = cyclesBetween(card, dates[0], dates[dates.length - 1]);

  return cycles.map((cycle): CycleSummary => {
    const inCycle = expenses.filter((e) => iso(e.date) >= cycle.start && iso(e.date) <= cycle.end);
    const trackedSpent = round2(inCycle.reduce((s, e) => s + Number(e.totalAmount ?? e.amount), 0));
    const { paidAt = null, actualAmount = null } = saved.get(cycle.end) ?? {};
    const spent = actualAmount ?? trackedSpent;

    let status: CycleSummary['status'];
    if (today <= cycle.end) status = 'open';
    else if (paidAt) status = 'paid';
    else if (spent <= 0) status = 'empty';
    else if (today < cycle.statementDate) status = 'closed';
    else if (today > cycle.dueDate) status = 'overdue';
    else status = 'due';

    return {
      ...cycle,
      spent,
      trackedSpent,
      actualAmount,
      count: inCycle.length,
      paidAt,
      status,
      daysLeft: status === 'open' ? daysBetween(today, cycle.statementDate) : daysBetween(today, cycle.dueDate),
      expenses: inCycle.map((e) => ({
        id: e.id,
        item: e.item,
        paidTo: e.paidTo,
        date: iso(e.date),
        charged: Number(e.totalAmount ?? e.amount),
      })),
    };
  });
}
