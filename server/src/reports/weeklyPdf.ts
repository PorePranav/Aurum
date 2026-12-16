import fs from 'fs';
import path from 'path';

import PDFDocument from 'pdfkit';

import {
  formatDay,
  formatInr,
  formatInrExact,
  formatLongDate,
  formatWeekRange,
  todayInIndia,
} from './dates';
import { BILL_STATUS, type Slice, type WeeklyReport } from './weeklyReport';

const C = {
  text: '#111827',
  muted: '#6b7280',
  faint: '#9ca3af',
  grid: '#e5e7eb',
  panel: '#f9fafb',
  accent: '#a8832f',
  up: '#b91c1c',
  down: '#15803d',
  warn: '#b45309',
};

const BILL_COLOR = { paid: C.down, due: C.warn, overdue: C.up, closed: C.muted, empty: C.muted };

const FONT_DIR =
  [path.join(__dirname, '..', '..', 'assets', 'fonts'), path.join(__dirname, '..', '..', '..', 'assets', 'fonts')].find(
    (dir) => fs.existsSync(dir),
  ) ?? path.join(process.cwd(), 'assets', 'fonts');
const PAGE = { margin: 40, width: 595.28, height: 841.89 };
const CONTENT_W = PAGE.width - PAGE.margin * 2;

type Doc = PDFKit.PDFDocument;

function changeText(report: WeeklyReport, prevRange: string) {
  if (report.changePct === null) return { text: `Nothing logged in ${prevRange}`, color: C.muted };
  const pct = Math.round(Math.abs(report.changePct));
  if (pct === 0) return { text: `Same as ${prevRange}`, color: C.muted };
  const up = report.changePct > 0;
  return {
    text: `${pct}% ${up ? 'more' : 'less'} than ${prevRange}`,
    color: up ? C.up : C.down,
  };
}

export function renderWeeklyPdf(report: WeeklyReport): Promise<Buffer> {
  const doc = new PDFDocument({
    size: 'A4',
    margin: PAGE.margin,
    bufferPages: true,
    info: {
      Title: `Aurum weekly report, ${formatWeekRange(report.start)}`,
      Author: 'Aurum',
    },
  });

  doc.registerFont('regular', path.join(FONT_DIR, 'NotoSans-Regular.ttf'));
  doc.registerFont('bold', path.join(FONT_DIR, 'NotoSans-Bold.ttf'));

  const chunks: Buffer[] = [];
  doc.on('data', (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const bottom = PAGE.height - PAGE.margin - 20;
  let y = PAGE.margin;

  const ensure = (height: number) => {
    if (y + height > bottom) {
      doc.addPage();
      y = PAGE.margin;
    }
  };

  const text = (
    str: string,
    x: number,
    yy: number,
    opts: { font?: 'regular' | 'bold'; size?: number; color?: string; width?: number; align?: 'left' | 'right' | 'center' } = {},
  ) => {
    doc
      .font(opts.font ?? 'regular')
      .fontSize(opts.size ?? 10)
      .fillColor(opts.color ?? C.text)
      .text(str, x, yy, { width: opts.width, align: opts.align ?? 'left', lineBreak: !!opts.width, ellipsis: true, height: opts.width ? (opts.size ?? 10) * 1.6 : undefined });
  };

  const heading = (title: string, subtitle?: string) => {
    ensure(60);
    text(title, PAGE.margin, y, { font: 'bold', size: 13 });
    y += 19;
    if (subtitle) {
      text(subtitle, PAGE.margin, y, { size: 9, color: C.muted });
      y += 14;
    }
    y += 6;
  };

  const prevRange = formatWeekRange(
    new Date(new Date(`${report.start}T00:00:00Z`).getTime() - 7 * 864e5).toISOString().slice(0, 10),
  );

  text('AURUM', PAGE.margin, y, { font: 'bold', size: 10, color: C.accent });
  text(`Generated ${formatLongDate(todayInIndia())}`, PAGE.margin, y, {
    size: 9,
    color: C.muted,
    width: CONTENT_W,
    align: 'right',
  });
  y += 18;
  text('Weekly expense report', PAGE.margin, y, { font: 'bold', size: 22 });
  y += 32;
  text(`${formatWeekRange(report.start)} (Monday to Sunday) · ${report.user.name}`, PAGE.margin, y, {
    size: 11,
    color: C.muted,
  });
  y += 30;

  const tileGap = 10;
  const tileW = (CONTENT_W - tileGap * 3) / 4;
  const tileH = 74;
  const change = changeText(report, prevRange);
  const tiles: { label: string; value: string; detail: string; color?: string }[] = [
    { label: 'Spent this week', value: formatInr(report.total), detail: change.text, color: change.color },
    { label: 'Daily average', value: formatInr(report.dailyAverage), detail: `Over ${report.daysElapsed} days` },
    { label: 'Expenses', value: String(report.count), detail: `Last week: ${formatInr(report.previousTotal)}` },
    {
      label: 'Biggest day',
      value: report.busiestDay ? formatInr(report.busiestDay.total) : '–',
      detail: report.busiestDay ? formatLongDate(report.busiestDay.date) : 'No spending',
    },
  ];
  tiles.forEach((t, i) => {
    const x = PAGE.margin + i * (tileW + tileGap);
    doc.roundedRect(x, y, tileW, tileH, 8).fill(C.panel);
    text(t.label, x + 10, y + 9, { size: 8.5, color: C.muted, width: tileW - 20 });
    text(t.value, x + 10, y + 22, { font: 'bold', size: 16, width: tileW - 20 });
    doc
      .font('regular')
      .fontSize(8)
      .fillColor(t.color ?? C.muted)
      .text(t.detail, x + 10, y + 47, { width: tileW - 20, height: 22, ellipsis: true });
  });
  y += tileH + 10;
  const owedNote = report.friendsOwe > 0 ? `   ·   Friends owe you ${formatInrExact(report.friendsOwe)}` : '';
  text(`${report.monthToDate.month} so far: ${formatInr(report.monthToDate.total)}${owedNote}`, PAGE.margin, y, {
    size: 9,
    color: C.muted,
  });
  y += 28;

  if (report.cards.length) {
    heading('Cards', `As of ${formatLongDate(todayInIndia())}`);
    const cx = { name: PAGE.margin, cycle: PAGE.margin + 120, limit: PAGE.margin + 205, bill: PAGE.margin + 345 };
    text('Card', cx.name, y, { size: 8.5, color: C.muted });
    text('This cycle', cx.cycle, y, { size: 8.5, color: C.muted });
    text('Limit used', cx.limit, y, { size: 8.5, color: C.muted });
    text('Last bill', cx.bill, y, { size: 8.5, color: C.muted });
    y += 15;
    doc.moveTo(PAGE.margin, y - 3).lineTo(PAGE.margin + CONTENT_W, y - 3).lineWidth(0.5).strokeColor(C.grid).stroke();
    for (const c of report.cards) {
      ensure(34);
      const pct = Math.min(c.limitUsed, 1);
      text(c.name, cx.name, y + 2, { font: 'bold', size: 10, width: 112 });
      text(formatInr(c.cycleSpent), cx.cycle, y + 2, { font: 'bold', size: 10, width: 80 });
      text(c.billOn ? `Bill on ${formatDay(c.billOn)}` : '', cx.cycle, y + 16, { size: 8, color: C.muted, width: 80 });
      if (c.limit > 0) {
        doc.roundedRect(cx.limit, y + 6, 70, 6, 3).fill(C.grid);
        if (pct > 0) doc.roundedRect(cx.limit, y + 6, Math.max(70 * pct, 3), 6, 3).fill(pct >= 0.9 ? C.up : pct >= 0.7 ? C.warn : C.accent);
        text(`${Math.round(c.limitUsed * 100)}%`, cx.limit + 76, y + 2, { font: 'bold', size: 10, width: 50 });
        text(`of ${formatInr(c.limit)}`, cx.limit, y + 16, { size: 8, color: C.muted, width: 130 });
      } else text('No limit set', cx.limit, y + 2, { size: 9, color: C.muted, width: 130 });
      if (c.lastBill) {
        text(formatInrExact(c.lastBill.amount), cx.bill, y + 2, { font: 'bold', size: 10, width: 100 });
        text(BILL_STATUS[c.lastBill.status], cx.bill, y + 2, {
          font: 'bold',
          size: 9,
          color: BILL_COLOR[c.lastBill.status],
          width: PAGE.margin + CONTENT_W - cx.bill,
          align: 'right',
        });
        text(`Due ${formatDay(c.lastBill.dueDate)}`, cx.bill, y + 16, { size: 8, color: C.muted, width: 100 });
      } else text('No bill yet', cx.bill, y + 2, { size: 9, color: C.muted, width: 150 });
      y += 34;
    }
    y += 12;
  }

  if (report.count === 0) {
    text('No expenses were logged this week.', PAGE.margin, y, { size: 12, color: C.muted });
    return finish();
  }

  heading('Day by day');
  {
    const chartH = 110;
    const axisW = 44;
    const plotW = CONTENT_W - axisW;
    const max = niceMax(Math.max(...report.days.map((d) => d.total)));
    const slot = plotW / 7;
    const barW = Math.min(24, slot * 0.5);

    ensure(chartH + 50);
    for (const t of [max, max / 2, 0]) {
      const ty = y + chartH - (t / max) * chartH;
      doc.moveTo(PAGE.margin + axisW, ty).lineTo(PAGE.margin + CONTENT_W, ty).lineWidth(0.5).strokeColor(C.grid).stroke();
      text(compact(t), PAGE.margin, ty - 5, { size: 7.5, color: C.faint, width: axisW - 6, align: 'right' });
    }
    report.days.forEach((d, i) => {
      const h = (d.total / max) * chartH;
      const x = PAGE.margin + axisW + i * slot + (slot - barW) / 2;
      if (h > 0) roundedTop(doc, x, y + chartH - h, barW, Math.max(h, 1.5), 3, C.accent);
      text(d.label, PAGE.margin + axisW + i * slot, y + chartH + 6, { size: 8.5, color: C.muted, width: slot, align: 'center' });
      text(d.total ? formatInr(d.total) : '–', PAGE.margin + axisW + i * slot, y + chartH + 19, {
        size: 8.5,
        font: 'bold',
        width: slot,
        align: 'center',
      });
    });
    y += chartH + 44;
  }

  bars('By category', 'Share of this week’s spending', report.byCategory);
  bars('How you paid', 'Card payments are split by card', report.byPayment);

  heading('What changed', `By category, compared with ${prevRange}`);
  if (!report.changes.length) {
    text('Same as the week before.', PAGE.margin, y, { size: 10, color: C.muted });
    y += 20;
  }
  for (const c of report.changes) {
    ensure(18);
    text(c.label, PAGE.margin, y, { size: 10, width: 200 });
    text(`${formatInr(c.lastWeek)} to ${formatInr(c.thisWeek)}`, PAGE.margin + 210, y, { size: 9.5, color: C.muted, width: 180 });
    text(`${c.diff > 0 ? '+' : '−'}${formatInr(Math.abs(c.diff))}`, PAGE.margin + 390, y, {
      size: 10,
      font: 'bold',
      color: c.diff > 0 ? C.up : C.down,
      width: CONTENT_W - 390,
      align: 'right',
    });
    y += 18;
  }
  y += 14;

  heading('Biggest expenses');
  for (const e of report.top) {
    ensure(30);
    text(e.item, PAGE.margin, y, { font: 'bold', size: 10, width: 330 });
    text(formatInrExact(e.amount), PAGE.margin, y, { font: 'bold', size: 10, width: CONTENT_W, align: 'right' });
    text(`${e.paidTo} · ${e.category} · ${e.payment} · ${formatDay(e.date)}`, PAGE.margin, y + 14, {
      size: 8.5,
      color: C.muted,
      width: CONTENT_W,
    });
    y += 32;
  }

  doc.addPage();
  y = PAGE.margin;
  heading('All expenses this week', `${report.count} expenses, oldest first. Split bills show your share.`);
  const cols = [
    { label: 'Date', w: 52 },
    { label: 'Item', w: 105 },
    { label: 'Paid to', w: 85 },
    { label: 'Category', w: 85 },
    { label: 'Payment', w: 120 },
    { label: 'Amount', w: CONTENT_W - 447, align: 'right' as const },
  ];
  const row = (values: string[], opts: { font?: 'regular' | 'bold'; color?: string } = {}) => {
    let x = PAGE.margin;
    values.forEach((v, i) => {
      text(v, x, y, { size: 8.5, width: cols[i].w - 6, align: cols[i].align, font: opts.font, color: opts.color });
      x += cols[i].w;
    });
  };
  const tableHeader = () => {
    row(cols.map((c) => c.label), { font: 'bold', color: C.muted });
    y += 15;
    doc.moveTo(PAGE.margin, y - 3).lineTo(PAGE.margin + CONTENT_W, y - 3).lineWidth(0.5).strokeColor(C.grid).stroke();
  };
  tableHeader();
  for (const e of report.expenses) {
    if (y + 16 > bottom) {
      doc.addPage();
      y = PAGE.margin;
      tableHeader();
    }
    row([formatDay(e.date), e.item, e.paidTo, e.category, e.payment, formatInrExact(e.amount)]);
    y += 16;
  }
  doc.moveTo(PAGE.margin, y).lineTo(PAGE.margin + CONTENT_W, y).lineWidth(0.5).strokeColor(C.grid).stroke();
  y += 6;
  row(['', 'Total', '', '', '', formatInrExact(report.total)], { font: 'bold' });

  return finish();

  function bars(title: string, subtitle: string, slices: Slice[]) {
    heading(title, subtitle);
    const labelW = 150;
    const valueW = 110;
    const barMax = CONTENT_W - labelW - valueW - 10;
    const max = Math.max(...slices.map((s) => s.total), 1);
    for (const s of slices) {
      ensure(18);
      text(s.label, PAGE.margin, y, { size: 9.5, width: labelW - 8 });
      const w = Math.max((s.total / max) * barMax, 1.5);
      roundedRight(doc, PAGE.margin + labelW, y + 3, w, 8, 3, C.accent);
      text(`${formatInr(s.total)}  ·  ${Math.round(s.share * 100)}%`, PAGE.margin + CONTENT_W - valueW, y, {
        size: 9.5,
        width: valueW,
        align: 'right',
      });
      y += 18;
    }
    y += 14;
  }

  function finish() {
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      doc.page.margins.bottom = 0;
      doc
        .font('regular')
        .fontSize(8)
        .fillColor(C.faint)
        .text(`Aurum · ${formatWeekRange(report.start)} · Page ${i + 1} of ${range.count}`, PAGE.margin, PAGE.height - PAGE.margin, {
          width: CONTENT_W,
          align: 'center',
          lineBreak: false,
        });
    }
    doc.end();
    return done;
  }
}

function niceMax(value: number) {
  if (value <= 0) return 1000;
  const exp = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 4, 5, 10].find((s) => s * exp >= value) ?? 10;
  return step * exp;
}

const compactFmt = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 1,
});
const compact = (n: number) => (n === 0 ? '₹0' : compactFmt.format(n));

function roundedTop(doc: Doc, x: number, y: number, w: number, h: number, r: number, color: string) {
  const rr = Math.min(r, h, w / 2);
  doc
    .moveTo(x, y + h)
    .lineTo(x, y + rr)
    .quadraticCurveTo(x, y, x + rr, y)
    .lineTo(x + w - rr, y)
    .quadraticCurveTo(x + w, y, x + w, y + rr)
    .lineTo(x + w, y + h)
    .closePath()
    .fill(color);
}

function roundedRight(doc: Doc, x: number, y: number, w: number, h: number, r: number, color: string) {
  const rr = Math.min(r, w, h / 2);
  doc
    .moveTo(x, y)
    .lineTo(x + w - rr, y)
    .quadraticCurveTo(x + w, y, x + w, y + rr)
    .lineTo(x + w, y + h - rr)
    .quadraticCurveTo(x + w, y + h, x + w - rr, y + h)
    .lineTo(x, y + h)
    .closePath()
    .fill(color);
}
