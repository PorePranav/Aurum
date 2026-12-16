import 'dotenv/config';

import { todayInIndia } from '../src/reports/dates';
import { sendReminders } from '../src/reports/reminders';
import { prisma } from '../src/utils/prisma';

const date = process.argv.find((a) => a.startsWith('--date='))?.slice(7) ?? todayInIndia();

sendReminders(date)
  .then((sent) => console.log(sent.length ? sent : `Nothing to remind about on ${date}`))
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
