import { NextFunction, Request, Response } from 'express';

import { startOfWeek, todayInIndia } from '../reports/dates';
import { sendReminders } from '../reports/reminders';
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

const cronAllowed = (req: Request) => {
  const secret = process.env.CRON_SECRET;
  return Boolean(secret) && req.headers.authorization === `Bearer ${secret}`;
};

export const weeklyCron = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  if (!cronAllowed(req)) return next(new AppError('Not allowed', 401));
  res.status(200).json({ status: 'success', data: await sendWeeklyReports() });
});

export const remindersCron = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  if (!cronAllowed(req)) return next(new AppError('Not allowed', 401));
  res.status(200).json({ status: 'success', data: await sendReminders() });
});
