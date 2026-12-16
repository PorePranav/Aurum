import { NextFunction, Request, Response } from 'express';

import { cardHistory, loadCards } from '../cards/billing';
import { cycleFor } from '../cards/cycles';
import { addDays, todayInIndia } from '../reports/dates';
import AppError from '../utils/AppError';
import catchAsync from '../utils/catchAsync';
import { prisma } from '../utils/prisma';

export const getAllCards = catchAsync(async (_req: Request, res: Response) => {
  const cards = await prisma.paymentCard.findMany({
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });

  res.status(200).json({
    status: 'success',
    data: cards,
  });
});

const findCard = async (cardId: string) => {
  const card = (await loadCards()).find((c) => c.id === cardId);
  if (!card) throw new AppError('Card not found', 404);
  return card;
};

const toEntry = (e: { month: Date; value: unknown; redeemed: unknown }) => ({
  month: e.month.toISOString().slice(0, 7),
  value: Number(e.value),
  redeemed: e.redeemed === null ? null : Number(e.redeemed),
});

export async function cardsOverview(userId: string, today = todayInIndia()) {
  const cards = await loadCards();
  const [histories, entries] = await Promise.all([
    Promise.all(cards.map((card) => cardHistory(userId, card, today))),
    prisma.rewardEntry.findMany({ where: { userId }, orderBy: { month: 'desc' } }),
  ]);

  return cards.map((card, i) => {
    const cycles = histories[i];
    const strip = <T extends { expenses: unknown }>({ expenses: _e, ...rest }: T) => rest;
    const current = cycles.find((c) => c.status === 'open') ?? null;
    const lastBill = cycles.find((c) => c.end < today) ?? null;

    return {
      card,
      current,
      lastBill: lastBill && strip(lastBill),
      unpaid: cycles.filter((c) => ['due', 'overdue', 'closed'].includes(c.status)).map(strip),
      rewards: entries.filter((e) => e.cardId === card.id).map(toEntry),
    };
  });
}

export async function upcomingBills(userId: string, today: string, withinDays: number) {
  const cards = await cardsOverview(userId, today);
  const limit = addDays(today, withinDays);
  return cards.flatMap(({ card, unpaid }) =>
    unpaid
      .filter((b) => b.dueDate <= limit)
      .map((b) => ({ card: card.name, amount: b.spent, dueDate: b.dueDate, overdue: b.status === 'overdue' })),
  );
}

export const getOverview = catchAsync(async (req: Request, res: Response) => {
  res.status(200).json({ status: 'success', data: await cardsOverview(req.user!.id) });
});

export const getStatements = catchAsync(async (req: Request, res: Response) => {
  const card = await findCard(req.params.cardId as string);
  const cycles = await cardHistory(req.user!.id, card);
  res.status(200).json({ status: 'success', data: cycles.filter((c) => c.status !== 'open') });
});

export const updateCard = catchAsync(async (req: Request, res: Response) => {
  const card = await findCard(req.params.cardId as string);
  await prisma.paymentCard.update({ where: { id: card.id }, data: req.body });
  res.status(200).json({ status: 'success', data: await findCard(card.id) });
});

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export const updateStatement = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const card = await findCard(req.params.cardId as string);
  const cycleEnd = String(req.params.cycleEnd);
  if (!datePattern.test(cycleEnd) || cycleFor(card, cycleEnd).end !== cycleEnd)
    return next(new AppError('That is not a statement end date for this card', 400));

  const where = { userId: req.user!.id, cardId: card.id, cycleEnd: new Date(`${cycleEnd}T00:00:00.000Z`) };
  const changes = {
    ...(req.body.paid !== undefined && { paidAt: req.body.paid ? new Date() : null }),
    ...(req.body.actualAmount !== undefined && { actualAmount: req.body.actualAmount }),
  };

  const statement = await prisma.cardStatement.upsert({
    where: { userId_cardId_cycleEnd: where },
    update: changes,
    create: { ...where, ...changes },
  });

  if (!statement.paidAt && statement.actualAmount === null)
    await prisma.cardStatement.delete({ where: { id: statement.id } });

  res.status(200).json({ status: 'success', data: { cycleEnd } });
});

export const saveRewardEntry = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const card = await findCard(req.params.cardId as string);
  const month = String(req.params.month);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return next(new AppError('Month must look like 2026-12', 400));

  const where = { userId: req.user!.id, cardId: card.id, month: new Date(`${month}-01T00:00:00.000Z`) };
  const data = { value: req.body.value, redeemed: req.body.redeemed ?? null };
  const entry = await prisma.rewardEntry.upsert({
    where: { userId_cardId_month: where },
    update: data,
    create: { ...where, ...data },
  });

  res.status(200).json({ status: 'success', data: toEntry(entry) });
});
