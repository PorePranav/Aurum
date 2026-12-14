import { NextFunction, Request, Response } from 'express';

import AppError from '../utils/AppError';
import { PrismaError } from '../types/customTypes';

const handleDuplicateErrorDB = (err: PrismaError) => {
  if (err.meta?.target?.includes('email')) {
    return new AppError('Account with this email already exists', 409);
  }

  return new AppError('Resource with these values already exists', 409);
};

const toAppError = (err: unknown): AppError | null => {
  if (err instanceof AppError) return err;

  const e = err as PrismaError & { type?: string };

  switch (e?.code) {
    case 'P2002':
      return handleDuplicateErrorDB(e);
    case 'P2003':
      return new AppError('Foreign key constraint failed. Please check the ID', 400);
    case 'P2023':
      return new AppError('Malformed ID. Please check the ID format', 400);
    case 'P2025':
      return new AppError('Resource not found', 404);
  }

  switch (e?.name) {
    case 'JsonWebTokenError':
      return new AppError('Invalid token. Please log in again!', 401);
    case 'TokenExpiredError':
      return new AppError('Token expired. Please log in again!', 401);
  }

  if (e?.type === 'entity.parse.failed')
    return new AppError('Request body is not valid JSON', 400);

  return null;
};

const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  const appError = toAppError(err);
  const isDev = process.env.NODE_ENV === 'development';

  if (!appError) {
    console.error('Unexpected error:', err);

    res.status(500).json({
      status: 'error',
      message: isDev && err instanceof Error ? err.message : 'Something went wrong!',
      ...(isDev && err instanceof Error ? { stack: err.stack } : {}),
    });
    return;
  }

  res.status(appError.statusCode).json({
    status: appError.status,
    message: appError.message,
  });
};

export default errorHandler;
