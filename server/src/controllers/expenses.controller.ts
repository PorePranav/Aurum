import { NextFunction, Request, Response } from 'express';

import AppError from '../utils/AppError';
import catchAsync from '../utils/catchAsync';
import { prisma } from '../utils/prisma';
import { Prisma } from '../../prisma/generated';
import {
  listExpensesQuerySchema,
  type SplitInput,
} from '../validators/expense.validations';

const expenseInclude = {
  category: { select: { id: true, name: true } },
  card: { select: { id: true, name: true } },
  shares: {
    select: {
      id: true,
      amount: true,
      settledAt: true,
      friend: { select: { id: true, name: true } },
    },
    orderBy: { friend: { name: 'asc' } },
  },
} as const;

type CardFields = { paymentMethod?: string | null; cardId?: string | null };

const withCardRule = <T extends CardFields>(body: T, existing?: CardFields): T => {
  const method =
    body.paymentMethod !== undefined ? body.paymentMethod : existing?.paymentMethod;
  const cardId = body.cardId !== undefined ? body.cardId : existing?.cardId;

  if (method === 'CARD') {
    if (!cardId) throw new AppError('Please choose which card you paid with', 400);
    return { ...body, cardId };
  }

  return { ...body, cardId: null };
};

const toPaise = (n: number) => Math.round(n * 100);

async function resolveSplit(userId: string, split: SplitInput) {
  const ids = split.shares.map((s) => s.friendId);
  if (new Set(ids).size !== ids.length)
    throw new AppError('Each friend can only appear once in a split', 400);

  const found = await prisma.friend.count({ where: { id: { in: ids }, userId } });
  if (found !== ids.length) throw new AppError('Friend not found', 404);

  const friendsPaise = split.shares.reduce((s, x) => s + toPaise(x.amount), 0);
  const myPaise = toPaise(split.total) - friendsPaise;
  if (myPaise < 0)
    throw new AppError("Friends' shares add up to more than the total bill", 400);

  return { myShare: myPaise / 100, total: split.total, shares: split.shares };
}

const searchFilter = (q: string): Prisma.ExpenseWhereInput => {
  const text = { contains: q, mode: 'insensitive' as const };
  const conditions: Prisma.ExpenseWhereInput[] = [
    { item: text },
    { paidTo: text },
    { description: text },
    { category: { name: text } },
    { card: { name: text } },
    { shares: { some: { friend: { name: text } } } },
  ];

  const amount = Number(q.replace(/[₹,\s]/g, ''));
  if (q.trim() && Number.isFinite(amount) && amount > 0)
    conditions.push({ amount }, { totalAmount: amount });

  return { OR: conditions };
};

export const getAllExpenses = catchAsync(
  async (req: Request, res: Response) => {
    const { page, limit, q } = listExpensesQuerySchema.parse(req.query);
    const where: Prisma.ExpenseWhereInput = {
      userId: req.user!.id,
      ...(q && searchFilter(q)),
    };
    const orderBy: Prisma.ExpenseOrderByWithRelationInput[] = [
      { date: 'desc' },
      { createdAt: 'desc' },
      { id: 'desc' },
    ];

    if (!page) {
      const expenses = await prisma.expense.findMany({
        where,
        include: expenseInclude,
        orderBy,
      });

      return res.status(200).json({
        status: 'success',
        length: expenses.length,
        data: expenses,
      });
    }

    const [total, expenses] = await prisma.$transaction([
      prisma.expense.count({ where }),
      prisma.expense.findMany({
        where,
        include: expenseInclude,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    res.status(200).json({
      status: 'success',
      length: expenses.length,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      data: expenses,
    });
  },
);

export const createExpense = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { split, ...fields } = req.body;
    const resolved = split ? await resolveSplit(userId, split) : null;

    const newExpense = await prisma.expense.create({
      data: {
        ...withCardRule(fields),
        userId,
        amount: resolved ? resolved.myShare : fields.amount,
        totalAmount: resolved ? resolved.total : null,
        ...(resolved && {
          shares: {
            create: resolved.shares.map((s) => ({ friendId: s.friendId, amount: s.amount })),
          },
        }),
      },
      include: expenseInclude,
    });

    res.status(201).json({
      status: 'success',
      data: newExpense,
    });
  },
);

const findOwnExpense = (req: Request) =>
  prisma.expense.findFirst({
    where: { id: req.params.expenseId as string, userId: req.user!.id },
    include: { shares: true },
  });

export const updateExpense = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const existing = await findOwnExpense(req);

    if (!existing) return next(new AppError('Expense not found', 404));

    const { split, ...fields } = req.body;
    const data = withCardRule(fields, existing);

    const updatedExpense = await prisma.$transaction(async (tx) => {
      if (split) {
        const resolved = await resolveSplit(req.user!.id, split);

        const previous = new Map(existing.shares.map((s) => [s.friendId, s]));
        await tx.expenseShare.deleteMany({ where: { expenseId: existing.id } });
        await tx.expenseShare.createMany({
          data: resolved.shares.map((s) => {
            const old = previous.get(s.friendId);
            const unchanged = old && toPaise(Number(old.amount)) === toPaise(s.amount);
            return {
              expenseId: existing.id,
              friendId: s.friendId,
              amount: s.amount,
              settledAt: unchanged ? old.settledAt : null,
            };
          }),
        });

        data.amount = resolved.myShare;
        data.totalAmount = resolved.total;
      } else if (split === null && existing.totalAmount !== null) {
        await tx.expenseShare.deleteMany({ where: { expenseId: existing.id } });
        data.amount ??= Number(existing.totalAmount);
        data.totalAmount = null;
      } else if (existing.totalAmount !== null && data.amount !== undefined) {
        throw new AppError('This bill is split: send the split to change amounts', 400);
      }

      if (data.amount !== undefined && !(data.amount > 0) && !split)
        throw new AppError('Amount must be greater than 0', 400);

      return tx.expense.update({
        where: { id: existing.id },
        data,
        include: expenseInclude,
      });
    });

    res.status(200).json({
      status: 'success',
      data: updatedExpense,
    });
  },
);

export const deleteExpense = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const existingExpense = await findOwnExpense(req);

    if (!existingExpense) return next(new AppError('Expense not found', 404));

    await prisma.expense.delete({ where: { id: existingExpense.id } });

    res.status(204).send();
  },
);
