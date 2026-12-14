import cron from 'node-cron';

import { REPORT_TIME_ZONE } from '../reports/dates';
import { sendWeeklyReports } from '../reports/sendWeeklyReport';

export function startScheduler() {
  if (process.env.ENABLE_LOCAL_CRON !== 'true') return;

  cron.schedule(
    '0 10 * * 1',
    async () => {
      try {
        const results = await sendWeeklyReports();
        console.log('Weekly report sent:', results);
      } catch (err) {
        console.error('Weekly report failed:', err);
      }
    },
    { timezone: REPORT_TIME_ZONE },
  );

  console.log('Weekly report email scheduled for Mondays 10:00 IST');
}
