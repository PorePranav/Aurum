import { upcomingBills } from '../controllers/cards.controller';
import { createTransport } from '../utils/mailer';
import { prisma } from '../utils/prisma';
import { formatDay, formatInr, formatInrExact, formatWeekRange, lastCompleteWeek, todayInIndia } from './dates';
import { renderWeeklyPdf } from './weeklyPdf';
import { buildWeeklyReport, type WeeklyReport } from './weeklyReport';

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

type Bill = Awaited<ReturnType<typeof upcomingBills>>[number];

function billsHtml(bills: Bill[]) {
  if (!bills.length) return '';
  const rows = bills
    .map(
      (b) =>
        `<li>${escapeHtml(b.card)}: <b>${formatInrExact(b.amount)}</b> ${b.overdue ? `<span style="color:#b91c1c">overdue since ${formatDay(b.dueDate)}</span>` : `due ${formatDay(b.dueDate)}`}</li>`,
    )
    .join('');
  return `<p>Card bills due in the next 7 days:</p><ul>${rows}</ul>`;
}

function emailHtml(r: WeeklyReport, bills: Bill[], appUrl?: string) {
  const change =
    r.changePct === null
      ? ''
      : ` (${Math.round(Math.abs(r.changePct))}% ${r.changePct >= 0 ? 'more' : 'less'} than the week before)`;
  const top = r.byCategory
    .slice(0, 3)
    .map((c) => `<li>${escapeHtml(c.label)}: ${formatInr(c.total)}</li>`)
    .join('');
  const link = appUrl
    ? `<p><a href="${appUrl}/reports/weekly?week=${r.start}">Open this week in Aurum</a></p>`
    : '';

  return `<div style="font-family:Arial,sans-serif;color:#111827;line-height:1.5">
  <p>Hi ${escapeHtml(r.user.name.split(' ')[0])},</p>
  <p>You spent <b>${formatInr(r.total)}</b> across ${r.count} expenses in the week of ${formatWeekRange(r.start)}${change}.</p>
  ${top ? `<p>Top categories:</p><ul>${top}</ul>` : ''}
  ${billsHtml(bills)}
  ${r.friendsOwe > 0 ? `<p>Friends still owe you <b>${formatInr(r.friendsOwe)}</b> from split bills.</p>` : ''}
  <p>The full report, with day-by-day spending, cards and every expense, is attached as a PDF.</p>
  ${link}
  <p style="color:#6b7280;font-size:12px">Sent by Aurum every Monday at 10 AM.</p>
</div>`;
}

export type SendResult = { email: string; week: string; total: number; count: number };

export async function sendWeeklyReports(weekStart?: string): Promise<SendResult[]> {
  const week = weekStart ?? lastCompleteWeek(todayInIndia());
  const transport = createTransport();
  const users = await prisma.user.findMany({ select: { id: true } });
  const results: SendResult[] = [];

  for (const { id } of users) {
    const report = await buildWeeklyReport(id, week);
    const bills = await upcomingBills(id, todayInIndia(), 7);
    const pdf = await renderWeeklyPdf(report);
    const to = process.env.REPORT_EMAIL_TO || report.user.email;

    await transport.sendMail({
      from: process.env.REPORT_EMAIL_FROM || `Aurum <${process.env.SMTP_USER}>`,
      to,
      subject: `Your week in spending: ${formatInr(report.total)} (${formatWeekRange(week)})`,
      html: emailHtml(report, bills, process.env.FRONTEND_URL),
      attachments: [
        {
          filename: `aurum-weekly-report-${week}.pdf`,
          content: pdf,
          contentType: 'application/pdf',
        },
      ],
    });

    results.push({ email: to, week, total: report.total, count: report.count });
  }

  return results;
}
