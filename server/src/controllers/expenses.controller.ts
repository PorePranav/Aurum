import { NextFunction, Request, Response } from 'express';

import catchAsync from '../utils/catchAsync';
import { prisma } from '../utils/prisma';
import AppError from '../utils/AppError';

export const getAllExpenses = catchAsync(
  async (req: Request, res: Response) => {
    const expenses = await prisma.expense.findMany({
      where: { userId: req.user!.id },
      include: { category: { select: { id: true, name: true } } },
      orderBy: {
        date: 'desc'
      }
    });

    res.status(200).json({
      status: 'success',
      length: expenses.length,
      data: expenses,
    });
  },
);

export const createExpense = catchAsync(async (req: Request, res: Response) => {
  const newExpense = await prisma.expense.create({
    data: { ...req.body, userId: req.user!.id },
  });

  res.status(200).json({
    status: 'success',
    data: newExpense,
  });
});

export const updateExpense = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const expenseId = req.params.expenseId as string;

  const existingExpense = await prisma.expense.findUnique({
    where: {id: expenseId}
  });

  if (!existingExpense) return next(new AppError('Expense not found', 404));

  const updatedExpense = await prisma.expense.update({where: {id: expenseId}, data: req.body});

  res.status(200).json({
    status: 'success',
    data: updatedExpense
  })

})
