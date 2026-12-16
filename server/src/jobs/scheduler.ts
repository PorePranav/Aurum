import cron from 'node-cron';

import { REPORT_TIME_ZONE } from '../reports/dates';
import { sendReminders } from '../reports/reminders';
import { sendWeeklyReports } from '../reports/sendWeeklyReport';

function schedule(expression: string, name: string, job: () => Promise<unknown>) {
  cron.schedule(
    expression,
    async () => {
      try {
        console.log(`${name} sent:`, await job());
      } catch (err) {
        console.error(`${name} failed:`, err);
      }
    },
    { timezone: REPORT_TIME_ZONE },
  );
}

export function startScheduler() {
  if (process.env.ENABLE_LOCAL_CRON !== 'true') return;

  schedule('0 10 * * 1', 'Weekly report', () => sendWeeklyReports());
  schedule('0 9 * * *', 'Reminders', () => sendReminders());

  console.log('Weekly report scheduled for Mondays 10:00 IST, reminders daily at 09:00 IST');
}
