import { createTransport, mailFrom, mailTo } from '../utils/mailer';
import { prisma } from '../utils/prisma';
import { formatDay, formatInr, formatInrExact, formatWeekRange, lastCompleteWeek, todayInIndia } from './dates';
import { renderWeeklyPdf } from './weeklyPdf';
import { BILL_STATUS, buildWeeklyReport, type WeeklyReport } from './weeklyReport';

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const cell = 'padding:6px 10px;border-bottom:1px solid #e5e7eb;text-align:left';

function cardsHtml(cards: WeeklyReport['cards']) {
  if (!cards.length) return '';
  const statusColor = { paid: '#15803d', overdue: '#b91c1c', due: '#b45309', closed: '#6b7280', empty: '#6b7280' };
  const rows = cards
    .map((c) => {
      const pct = Math.round(c.limitUsed * 100);
      const bill = c.lastBill
        ? `${formatInrExact(c.lastBill.amount)}, due ${formatDay(c.lastBill.dueDate)} <span style="color:${statusColor[c.lastBill.status]}">${BILL_STATUS[c.lastBill.status]}</span>`
        : '<span style="color:#6b7280">No bill yet</span>';
      return `<tr><td style="${cell}"><b>${escapeHtml(c.name)}</b></td><td style="${cell}">${formatInr(c.cycleSpent)}</td><td style="${cell};color:${pct >= 90 ? '#b91c1c' : pct >= 70 ? '#b45309' : '#111827'}">${c.limit > 0 ? `${pct}% of ${formatInr(c.limit)}` : 'No limit set'}</td><td style="${cell}">${bill}</td></tr>`;
    })
    .join('');
  const head = ['Card', 'This cycle', 'Limit used', 'Last bill']
    .map((h) => `<th style="${cell};color:#6b7280;font-weight:normal">${h}</th>`)
    .join('');
  return `<p>Your cards today:</p><table style="border-collapse:collapse;font-size:14px"><tr>${head}</tr>${rows}</table>`;
}

export function weeklyEmailHtml(r: WeeklyReport, appUrl?: string) {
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
  ${cardsHtml(r.cards)}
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
    const pdf = await renderWeeklyPdf(report);
    const to = mailTo(report.user.email);

    await transport.sendMail({
      from: mailFrom(),
      to,
      subject: `Your week in spending: ${formatInr(report.total)} (${formatWeekRange(week)})`,
      html: weeklyEmailHtml(report, process.env.FRONTEND_URL),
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
