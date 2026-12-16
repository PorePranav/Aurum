import { NextFunction, Request, Response } from 'express';

import AppError from '../utils/AppError';
import catchAsync from '../utils/catchAsync';
import { prisma } from '../utils/prisma';

const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
const monthDate = (month: string) => new Date(`${month}-01T00:00:00.000Z`);

const parseMonth = (req: Request) => {
  const month = String(req.params.month);
  if (!monthPattern.test(month)) throw new AppError('Month must look like 2026-12', 400);
  return month;
};

const findHolding = async (userId: string, id: string) => {
  const holding = await prisma.holding.findFirst({ where: { id, userId } });
  if (!holding) throw new AppError('Holding not found', 404);
  return holding;
};

export const getPortfolio = catchAsync(async (req: Request, res: Response) => {
  const holdings = await prisma.holding.findMany({
    where: { userId: req.user!.id },
    include: { values: { orderBy: { month: 'asc' } } },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });

  const months = new Map<string, Record<string, number>>();
  for (const h of holdings)
    for (const v of h.values) {
      const key = v.month.toISOString().slice(0, 7);
      months.set(key, { ...months.get(key), [h.id]: Number(v.amount) });
    }

  res.status(200).json({
    status: 'success',
    data: {
      holdings: holdings.map(({ values: _v, userId: _u, createdAt: _c, updatedAt: _up, ...h }) => h),
      snapshots: [...months.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, values]) => ({ month, values })),
    },
  });
});

export const createHolding = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const userId = req.user!.id;
  if (await prisma.holding.findFirst({ where: { userId, name: req.body.name } }))
    return next(new AppError('You already have a holding with that name', 409));

  const last = await prisma.holding.aggregate({ where: { userId }, _max: { sortOrder: true } });
  const holding = await prisma.holding.create({
    data: { ...req.body, note: req.body.note || null, userId, sortOrder: (last._max.sortOrder ?? 0) + 1 },
  });
  res.status(201).json({ status: 'success', data: holding });
});

export const updateHolding = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const userId = req.user!.id;
  const holding = await findHolding(userId, req.params.id as string);
  if (req.body.name && req.body.name !== holding.name && (await prisma.holding.findFirst({ where: { userId, name: req.body.name } })))
    return next(new AppError('You already have a holding with that name', 409));

  const data = { ...req.body, ...(req.body.note !== undefined && { note: req.body.note || null }) };
  res.status(200).json({ status: 'success', data: await prisma.holding.update({ where: { id: holding.id }, data }) });
});

export const saveSnapshot = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const userId = req.user!.id;
  const month = monthDate(parseMonth(req));
  const values: { holdingId: string; amount: number }[] = req.body.values;

  const owned = await prisma.holding.findMany({ where: { userId }, select: { id: true } });
  const ownedIds = new Set(owned.map((h) => h.id));
  if (values.some((v) => !ownedIds.has(v.holdingId))) return next(new AppError('Unknown holding in snapshot', 400));
  if (new Set(values.map((v) => v.holdingId)).size !== values.length)
    return next(new AppError('A holding appears twice in the snapshot', 400));

  await prisma.$transaction([
    prisma.holdingValue.deleteMany({ where: { month, holdingId: { in: [...ownedIds] } } }),
    prisma.holdingValue.createMany({ data: values.map((v) => ({ ...v, month })) }),
  ]);

  res.status(200).json({ status: 'success', data: { month: month.toISOString().slice(0, 7) } });
});

export const deleteSnapshot = catchAsync(async (req: Request, res: Response) => {
  const month = monthDate(parseMonth(req));
  await prisma.holdingValue.deleteMany({ where: { month, holding: { userId: req.user!.id } } });
  res.status(204).send();
});
