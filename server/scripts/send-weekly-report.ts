import 'dotenv/config';
import fs from 'fs';
import path from 'path';

import { lastCompleteWeek, startOfWeek, todayInIndia } from '../src/reports/dates';
import { sendWeeklyReports, weeklyEmailHtml } from '../src/reports/sendWeeklyReport';
import { renderWeeklyPdf } from '../src/reports/weeklyPdf';
import { buildWeeklyReport } from '../src/reports/weeklyReport';
import { prisma } from '../src/utils/prisma';

async function main() {
  const weekArg = process.argv.find((a) => a.startsWith('--week='))?.slice(7);
  const week = weekArg ? startOfWeek(weekArg) : lastCompleteWeek(todayInIndia());

  if (process.argv.includes('--pdf')) {
    const outDir = path.join(process.cwd(), 'reports-out');
    fs.mkdirSync(outDir, { recursive: true });
    for (const { id, email } of await prisma.user.findMany({ select: { id: true, email: true } })) {
      const file = path.join(outDir, `aurum-weekly-report-${week}-${email.split('@')[0]}.pdf`);
      const report = await buildWeeklyReport(id, week);
      fs.writeFileSync(file, await renderWeeklyPdf(report));
      fs.writeFileSync(file.replace(/\.pdf$/, '.html'), weeklyEmailHtml(report, process.env.FRONTEND_URL));
      console.log('Saved', file);
    }
    return;
  }

  console.log('Sent:', await sendWeeklyReports(week));
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
