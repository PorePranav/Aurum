import { addDays } from '../reports/dates';

export type CycleSettings = { statementDay: number; cycleEndDay: number; dueDays: number };

export type Cycle = { start: string; end: string; statementDate: string; dueDate: string };

const pad = (n: number) => String(n).padStart(2, '0');

const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

const dayOf = (year: number, month: number, day: number) => {
  const y = year + Math.floor((month - 1) / 12);
  const m = ((((month - 1) % 12) + 12) % 12) + 1;
  return `${y}-${pad(m)}-${pad(Math.min(day, daysIn(y, m)))}`;
};

const parts = (date: string) => [Number(date.slice(0, 4)), Number(date.slice(5, 7))] as const;

function build(settings: CycleSettings, year: number, month: number): Cycle {
  const end = dayOf(year, month, settings.cycleEndDay);
  const start = addDays(dayOf(year, month - 1, settings.cycleEndDay), 1);
  const statementMonth = settings.statementDay >= settings.cycleEndDay ? month : month + 1;
  const statementDate = dayOf(year, statementMonth, settings.statementDay);
  return { start, end, statementDate, dueDate: addDays(statementDate, settings.dueDays) };
}

export function cycleFor(settings: CycleSettings, date: string): Cycle {
  const [y, m] = parts(date);
  const current = build(settings, y, m);
  return date <= current.end ? current : build(settings, y, m + 1);
}

export function previousCycle(settings: CycleSettings, cycle: Cycle): Cycle {
  return cycleFor(settings, addDays(cycle.start, -1));
}

export function cyclesBetween(settings: CycleSettings, from: string, to: string): Cycle[] {
  const cycles: Cycle[] = [];
  let cycle = cycleFor(settings, to);
  while (cycle.end >= from) {
    cycles.push(cycle);
    cycle = previousCycle(settings, cycle);
  }
  return cycles;
}
