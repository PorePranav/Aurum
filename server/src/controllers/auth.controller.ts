import bcrypt from 'bcryptjs';
import { NextFunction, Request, Response } from 'express';

import AppError from '../utils/AppError';
import { clearAuthCookie, createSendToken } from '../utils/authUtils';
import catchAsync from '../utils/catchAsync';
import { prisma } from '../utils/prisma';

export const signupUser = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    if (process.env.ALLOW_SIGNUP !== 'true')
      return next(new AppError('Signups are disabled', 403));

    const { name, email, password, confirmPassword } = req.body;

    if (password !== confirmPassword)
      return next(new AppError('Passwords do not match', 400));

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
    });

    const { password: _password, ...sanitizedUser } = newUser;

    createSendToken(sanitizedUser, 201, res);
  },
);

export const loginUser = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    const doesPasswordMatch = user
      ? await bcrypt.compare(password, user.password)
      : false;

    if (!user || !doesPasswordMatch)
      return next(new AppError('Invalid credentials', 401));

    const { password: _password, ...sanitizedUser } = user;

    createSendToken(sanitizedUser, 200, res);
  },
);

export const getMe = catchAsync(async (req: Request, res: Response) => {
  const fetchedUser = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  res.status(200).json({
    status: 'success',
    data: fetchedUser,
  });
});

export const logout = (_req: Request, res: Response) => {
  clearAuthCookie(res).status(204).send();
};
