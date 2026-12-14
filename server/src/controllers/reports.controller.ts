import { NextFunction, Request, Response } from 'express';

import { startOfWeek, todayInIndia } from '../reports/dates';
import { sendWeeklyReports } from '../reports/sendWeeklyReport';
import { renderWeeklyPdf } from '../reports/weeklyPdf';
import { buildWeeklyReport } from '../reports/weeklyReport';
import AppError from '../utils/AppError';
import catchAsync from '../utils/catchAsync';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const downloadWeeklyPdf = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const week = typeof req.query.week === 'string' ? req.query.week : todayInIndia();
    if (!DATE_RE.test(week)) return next(new AppError('week must be YYYY-MM-DD', 400));

    const start = startOfWeek(week);
    const pdf = await renderWeeklyPdf(await buildWeeklyReport(req.user!.id, start));

    res
      .status(200)
      .type('application/pdf')
      .set('Content-Disposition', `attachment; filename="aurum-weekly-report-${start}.pdf"`)
      .send(pdf);
  },
);

export const weeklyCron = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const secret = process.env.CRON_SECRET;
    if (!secret || req.headers.authorization !== `Bearer ${secret}`)
      return next(new AppError('Not allowed', 401));

    const results = await sendWeeklyReports();
    res.status(200).json({ status: 'success', data: results });
  },
);
