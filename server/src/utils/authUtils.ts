import { Request, Response, NextFunction, CookieOptions } from 'express';
import jwt from 'jsonwebtoken';

import AppError from './AppError';
import catchAsync from './catchAsync';
import { prisma } from './prisma';
import { CustomJwtPayload, SafeUser } from '../types/customTypes';

const DAY_MS = 24 * 60 * 60 * 1000;

const sessionDays = () => Number(process.env.JWT_EXPIRES_IN) || 30;

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32)
    throw new Error('JWT_SECRET must be set and at least 32 characters long');

  return secret;
};

const cookieOptions = (): CookieOptions => {
  const sameSite =
    process.env.COOKIE_SAME_SITE === 'none'
      ? 'none'
      : process.env.COOKIE_SAME_SITE === 'strict'
        ? 'strict'
        : 'lax';

  return {
    httpOnly: true,
    secure: sameSite === 'none' || process.env.NODE_ENV === 'production',
    sameSite,
    path: '/',
  };
};

const signToken = (user: SafeUser) => {
  const payload: CustomJwtPayload = { id: user.id };

  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: sessionDays() * 24 * 60 * 60,
  });
};

export const createSendToken = (
  user: SafeUser,
  statusCode: number,
  res: Response,
) => {
  const token = signToken(user);

  const {
    passwordResetToken: _passwordResetToken,
    passwordChangedAt: _passwordChangedAt,
    passwordResetTokenExpiresAt: _passwordResetTokenExpiresAt,
    ...userData
  } = user;

  res
    .cookie('jwt', token, {
      ...cookieOptions(),
      expires: new Date(Date.now() + sessionDays() * DAY_MS),
    })
    .status(statusCode)
    .json({
      status: 'success',
      data: userData,
    });
};

export const clearAuthCookie = (res: Response) =>
  res.clearCookie('jwt', cookieOptions());

export const protectRoute = catchAsync(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = req.cookies?.jwt;

    if (!token)
      return next(
        new AppError('You are not logged in! Please log in to get access.', 401),
      );

    const decoded = jwt.verify(token, getJwtSecret()) as CustomJwtPayload;

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, passwordChangedAt: true },
    });

    if (!user)
      return next(
        new AppError('The account for this session no longer exists.', 401),
      );

    if (
      user.passwordChangedAt &&
      decoded.iat &&
      user.passwordChangedAt.getTime() / 1000 > decoded.iat
    )
      return next(
        new AppError('Password was changed recently. Please log in again.', 401),
      );

    req.user = decoded;

    next();
  },
);
