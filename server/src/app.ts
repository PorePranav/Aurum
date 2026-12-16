import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Request, Response, NextFunction } from 'express';
import morgan from 'morgan';

import globalErrorHandler from './controllers/error.controller';
import authRouter from './routers/auth.routes';
import cardRouter from './routers/cards.routes';
import categoryRouter from './routers/categories.routes';
import expenseRouter from './routers/expenses.routes';
import friendRouter from './routers/friends.routes';
import portfolioRouter from './routers/portfolio.routes';
import reportRouter from './routers/reports.routes';
import AppError from './utils/AppError';

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(cookieParser());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  }),
);

app.use(express.json({ limit: '10kb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'tiny' : 'dev'));

app.get('/api/v1/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'success' });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/expenses', expenseRouter);
app.use('/api/v1/categories', categoryRouter);
app.use('/api/v1/cards', cardRouter);
app.use('/api/v1/reports', reportRouter);
app.use('/api/v1/friends', friendRouter);
app.use('/api/v1/portfolio', portfolioRouter);

app.all('/{*splat}', (req: Request, _res: Response, next: NextFunction) => {
  return next(
    new AppError(`Cannot find ${req.originalUrl} on this server`, 404),
  );
});

app.use(globalErrorHandler);

export default app;
