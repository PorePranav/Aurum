import { NextFunction, Request, Response } from 'express';

import AppError from '../utils/AppError';
import catchAsync from '../utils/catchAsync';
import { prisma } from '../utils/prisma';

const shareSelect = {
  id: true,
  amount: true,
  settledAt: true,
  expense: {
    select: { id: true, item: true, paidTo: true, date: true, totalAmount: true },
  },
} as const;

export const getFriends = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const [friends, open] = await Promise.all([
    prisma.friend.findMany({
      where: { userId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.expenseShare.groupBy({
      by: ['friendId'],
      where: { settledAt: null, friend: { userId } },
      _sum: { amount: true },
      _count: true,
    }),
  ]);

  const owed = new Map(open.map((o) => [o.friendId, o]));

  res.status(200).json({
    status: 'success',
    data: friends.map((f) => ({
      ...f,
      owes: Number(owed.get(f.id)?._sum.amount ?? 0),
      openCount: owed.get(f.id)?._count ?? 0,
    })),
  });
});

export const createFriend = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user!.id;
    const name: string = req.body.name;

    const clash = await prisma.friend.findFirst({
      where: { userId, name: { equals: name, mode: 'insensitive' } },
    });
    if (clash) return next(new AppError(`${clash.name} is already in your friends`, 409));

    const friend = await prisma.friend.create({
      data: { userId, name },
      select: { id: true, name: true },
    });

    res.status(201).json({ status: 'success', data: { ...friend, owes: 0, openCount: 0 } });
  },
);

const findOwnFriend = (req: Request) =>
  prisma.friend.findFirst({
    where: { id: req.params.friendId as string, userId: req.user!.id },
  });

export const getFriendShares = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const friend = await findOwnFriend(req);
    if (!friend) return next(new AppError('Friend not found', 404));

    const settled = req.query.status === 'settled';

    const shares = await prisma.expenseShare.findMany({
      where: { friendId: friend.id, settledAt: settled ? { not: null } : null },
      select: shareSelect,
      orderBy: settled ? { settledAt: 'desc' } : { expense: { date: 'desc' } },
      take: settled ? 50 : undefined,
    });

    res.status(200).json({ status: 'success', data: shares });
  },
);

export const settleFriend = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const friend = await findOwnFriend(req);
    if (!friend) return next(new AppError('Friend not found', 404));

    const { count } = await prisma.expenseShare.updateMany({
      where: { friendId: friend.id, settledAt: null },
      data: { settledAt: new Date() },
    });

    res.status(200).json({ status: 'success', data: { settled: count } });
  },
);

export const updateShare = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const share = await prisma.expenseShare.findFirst({
      where: { id: req.params.shareId as string, friend: { userId: req.user!.id } },
    });
    if (!share) return next(new AppError('Share not found', 404));

    const updated = await prisma.expenseShare.update({
      where: { id: share.id },
      data: { settledAt: req.body.settled ? new Date() : null },
      select: shareSelect,
    });

    res.status(200).json({ status: 'success', data: updated });
  },
);
