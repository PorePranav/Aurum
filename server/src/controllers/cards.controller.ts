import { Request, Response } from 'express';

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
