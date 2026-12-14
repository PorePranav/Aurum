import { HiArrowDownTray, HiChevronLeft, HiChevronRight } from 'react-icons/hi2';
import { useSearchParams } from 'react-router-dom';

import BreakdownBars from '../features/dashboard/BreakdownBars';
import ChangeBadge from '../features/dashboard/ChangeBadge';
import ColumnChart from '../features/dashboard/ColumnChart';
import Section from '../features/dashboard/Section';
import StatTile from '../features/dashboard/StatTile';
import ExpenseCard from '../features/expenses/ExpenseCard';
import { useExpenses } from '../features/expenses/useExpenses';
import { apiBaseUrl } from '../services/api';
import PageLayout from '../styles/PageLayout';
import SpinnerMini from '../ui/SpinnerMini';
import { formatAmountRounded, fromDateOnly, toDateOnly } from '../utils/dates';
import {
  addDays,
  computeWeekReport,
  formatWeekRange,
  startOfWeek,
} from '../utils/weekly';

const navButton = `
  flex h-10 w-10 items-center justify-center rounded-full border border-border
  bg-elevated text-primary transition-colors hover:border-accent/40 hover:text-accent
  disabled:cursor-not-allowed disabled:opacity-40
`;

export default function WeeklyReport() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { expenses, isPending, error } = useExpenses();

  const now = new Date();
  const thisWeek = startOfWeek(now);

  const param = searchParams.get('week');
  const requested = param && /^\d{4}-\d{2}-\d{2}$/.test(param) ? startOfWeek(fromDateOnly(param)) : thisWeek;
  const weekStart = requested > thisWeek ? thisWeek : requested;

  const isCurrentWeek = weekStart.getTime() === thisWeek.getTime();
  const goTo = (start: Date) =>
    setSearchParams(start.getTime() === thisWeek.getTime() ? {} : { week: toDateOnly(start) });

  const report = computeWeekReport(expenses, weekStart, now);
  const prevRange = formatWeekRange(addDays(weekStart, -7));
  const busiestIndex = report.busiestDay
    ? report.days.findIndex((d) => d.key === report.busiestDay!.key)
    : null;

  return (
    <PageLayout>
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-wide text-primary sm:text-4xl">
              Weekly report
            </h1>
            <p className="mt-2 text-muted">
              {isCurrentWeek ? 'This week so far' : 'Monday to Sunday'}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              className={navButton}
              onClick={() => goTo(addDays(weekStart, -7))}
              aria-label="Previous week"
            >
              <HiChevronLeft className="h-5 w-5" />
            </button>
            <p className="min-w-0 flex-1 text-center font-semibold text-primary sm:min-w-52">
              {formatWeekRange(weekStart)}
            </p>
            <button
              type="button"
              className={navButton}
              onClick={() => goTo(addDays(weekStart, 7))}
              disabled={isCurrentWeek}
              aria-label="Next week"
            >
              <HiChevronRight className="h-5 w-5" />
            </button>
            {!isCurrentWeek && (
              <button
                type="button"
                onClick={() => goTo(thisWeek)}
                className="rounded-xl px-3 py-2 text-sm text-accent hover:underline"
              >
                This week
              </button>
            )}
            <a
              href={`${apiBaseUrl}/reports/weekly/pdf?week=${toDateOnly(weekStart)}`}
              download
              aria-label="Download this week as PDF"
              className={navButton}
            >
              <HiArrowDownTray className="h-5 w-5" />
            </a>
          </div>
        </div>

        {isPending ? (
          <SpinnerMini />
        ) : error ? (
          <div className="rounded-3xl border border-danger/40 bg-surface p-10 text-center">
            <p className="text-lg text-danger">Could not load expenses: {error.message}</p>
          </div>
        ) : (
          <div className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <StatTile
                label="Spent this week"
                value={formatAmountRounded(report.total)}
                detail={<ChangeBadge pct={report.changePct} against={`the week of ${prevRange}`} />}
              />
              <StatTile
                label="Daily average"
                value={formatAmountRounded(report.dailyAverage)}
                detail={
                  isCurrentWeek
                    ? `Over ${report.daysElapsed} ${report.daysElapsed === 1 ? 'day' : 'days'} so far`
                    : 'Over 7 days'
                }
              />
              <StatTile
                label="Expenses"
                value={String(report.count)}
                detail={`Last week: ${formatAmountRounded(report.previousTotal)}`}
              />
              <StatTile
                label="Biggest day"
                value={report.busiestDay ? formatAmountRounded(report.busiestDay.total) : '–'}
                detail={
                  report.busiestDay
                    ? new Intl.DateTimeFormat('en-IN', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'short',
                      }).format(fromDateOnly(report.busiestDay.key))
                    : 'No spending this week'
                }
              />
            </div>

            {report.count === 0 ? (
              <div className="rounded-3xl border border-border bg-surface p-10 text-center">
                <p className="text-lg text-muted">No expenses in this week</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
                  <Section
                    title="Day by day"
                    subtitle="Tap a day for its total."
                    className="lg:col-span-2"
                  >
                    <ColumnChart
                      points={report.days}
                      highlightIndex={busiestIndex}
                      caption="Spending per day this week"
                    />
                  </Section>

                  <Section title="What changed" subtitle={`By category, vs ${prevRange}`}>
                    {report.changes.length ? (
                      <ul className="space-y-4 text-sm">
                        {report.changes.map((c) => (
                          <li key={c.key} className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-primary">{c.label}</p>
                              <p className="mt-0.5 text-xs text-muted">
                                {formatAmountRounded(c.lastWeek)} → {formatAmountRounded(c.thisWeek)}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 font-semibold ${c.diff > 0 ? 'text-danger' : 'text-success'}`}
                            >
                              {c.diff > 0 ? '↑ +' : '↓ −'}
                              {formatAmountRounded(Math.abs(c.diff))}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted">Same as the week before.</p>
                    )}
                  </Section>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
                  <Section title="By category">
                    <BreakdownBars slices={report.byCategory} maxRows={7} />
                  </Section>
                  <Section title="How you paid" subtitle="Card payments are split by card">
                    <BreakdownBars slices={report.byPayment} />
                  </Section>
                </div>

                <section>
                  <h2 className="mb-4 text-xl font-semibold text-primary">
                    Biggest expenses this week
                  </h2>
                  <div className="flex flex-col gap-3 sm:gap-4">
                    {report.top.map((expense) => (
                      <ExpenseCard key={expense.id} expense={expense} />
                    ))}
                  </div>
                </section>
              </>
            )}
          </div>
        )}
      </div>
    </PageLayout>
  );
}
