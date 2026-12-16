import { upcomingBills } from '../controllers/cards.controller';
import { createTransport, mailFrom, mailTo } from '../utils/mailer';
import { prisma } from '../utils/prisma';
import { addDays, formatDay, formatInrExact, todayInIndia } from './dates';
import { escapeHtml } from './sendWeeklyReport';

export const BILL_NUDGE_DAYS = 3;
export const PORTFOLIO_REMINDER_DAY = 15;

type Mail = { to: string; subject: string; html: string };

const wrap = (body: string) =>
  `<div style="font-family:Arial,sans-serif;color:#111827;line-height:1.5">${body}<p style="color:#6b7280;font-size:12px">Sent by Aurum.</p></div>`;

const link = (path: string, label: string) =>
  process.env.FRONTEND_URL ? `<p><a href="${process.env.FRONTEND_URL}${path}">${label}</a></p>` : '';

async function billNudge(user: { id: string; name: string; email: string }, today: string): Promise<Mail | null> {
  const dueOn = addDays(today, BILL_NUDGE_DAYS);
  const bills = (await upcomingBills(user.id, today, BILL_NUDGE_DAYS)).filter((b) => b.dueDate === dueOn);
  if (!bills.length) return null;

  const items = bills.map((b) => `<li>${escapeHtml(b.card)}: <b>${formatInrExact(b.amount)}</b></li>`).join('');
  const names = bills.map((b) => b.card).join(', ');
  return {
    to: mailTo(user.email),
    subject: `Card bill due ${formatDay(dueOn)}: ${names}`,
    html: wrap(`<p>Hi ${escapeHtml(user.name.split(' ')[0])},</p>
  <p>${bills.length === 1 ? 'This card bill is' : 'These card bills are'} due in ${BILL_NUDGE_DAYS} days, on ${formatDay(dueOn)}:</p>
  <ul>${items}</ul>
  <p>Once paid, mark ${bills.length === 1 ? 'it' : 'them'} as paid on the Cards page.</p>
  ${link('/cards', 'Open cards in Aurum')}`),
  };
}

async function portfolioNudge(user: { id: string; name: string; email: string }, today: string): Promise<Mail | null> {
  if (Number(today.slice(8, 10)) !== PORTFOLIO_REMINDER_DAY) return null;
  const month = new Date(`${today.slice(0, 7)}-01T00:00:00.000Z`);
  const saved = await prisma.holdingValue.count({ where: { month, holding: { userId: user.id } } });
  if (saved) return null;

  const monthName = new Intl.DateTimeFormat('en-IN', { month: 'long', timeZone: 'UTC' }).format(month);
  return {
    to: mailTo(user.email),
    subject: `Time to update your ${monthName} portfolio`,
    html: wrap(`<p>Hi ${escapeHtml(user.name.split(' ')[0])},</p>
  <p>It's the ${PORTFOLIO_REMINDER_DAY}th. Add this month's values to your portfolio so your net worth chart stays up to date.</p>
  ${link('/portfolio', 'Update portfolio in Aurum')}`),
  };
}

export async function sendReminders(today = todayInIndia()) {
  const users = await prisma.user.findMany({ select: { id: true, name: true, email: true } });
  const mails: Mail[] = [];
  for (const user of users) {
    for (const mail of [await billNudge(user, today), await portfolioNudge(user, today)]) if (mail) mails.push(mail);
  }
  if (!mails.length) return [];

  const transport = createTransport();
  for (const mail of mails) await transport.sendMail({ from: mailFrom(), ...mail });
  return mails.map(({ to, subject }) => ({ to, subject }));
}
