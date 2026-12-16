import { Link } from 'react-router-dom';

import { useUser } from '../features/authentication/useUser';
import BreakdownBars from '../features/dashboard/BreakdownBars';
import ChangeBadge from '../features/dashboard/ChangeBadge';
import MonthlyTrendChart from '../features/dashboard/MonthlyTrendChart';
import Section from '../features/dashboard/Section';
import StatTile from '../features/dashboard/StatTile';
import UpcomingPayments from '../features/dashboard/UpcomingPayments';
import CreateExpense from '../features/expenses/CreateExpense';
import ExpenseCard from '../features/expenses/ExpenseCard';
import { useExpenses } from '../features/expenses/useExpenses';
import { useFriends } from '../features/friends/useFriends';
import PageLayout from '../styles/PageLayout';
import SpinnerMini from '../ui/SpinnerMini';
import { formatAmount, formatAmountRounded } from '../utils/dates';
import { computeInsights, lastMonthName } from '../utils/insights';

const LATEST_COUNT = 10;

function greeting(hour: number) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  const { user } = useUser();
  const { expenses, isPending, error } = useExpenses();
  const { totalOwed } = useFriends();

  const now = new Date();
  const insights = computeInsights(expenses, now);

  const thisMonthName = new Intl.DateTimeFormat('en-IN', { month: 'long' }).format(now);
  const prevMonth = lastMonthName(now);
  const day = now.getDate();
  const comparePeriod = day === 1 ? `${prevMonth} 1` : `${prevMonth} 1–${day}`;
  const topCategory = insights.byCategory[0];

  return (
    <PageLayout>
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
          <div>
            <h1 className="text-3xl font-semibold tracking-wide text-primary sm:text-4xl">
              {greeting(now.getHours())}
              {user?.name ? `, ${user.name.split(' ')[0]}` : ''}
            </h1>
            <p className="mt-2 text-muted">Here’s where your money went in {thisMonthName}.</p>
          </div>
          <CreateExpense />
        </div>

        {isPending ? (
          <SpinnerMini />
        ) : error ? (
          <div className="rounded-3xl border border-danger/40 bg-surface p-10 text-center">
            <p className="text-lg text-danger">Could not load expenses: {error.message}</p>
          </div>
        ) : expenses.length === 0 ? (
          <div className="rounded-3xl border border-border bg-surface p-10 text-center">
            <p className="text-lg text-primary">No expenses yet</p>
            <p className="mt-2 text-muted">
              Add your first one with “Add Expense” and your insights will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <StatTile
                label={`Spent in ${thisMonthName}`}
                value={formatAmountRounded(insights.thisMonthTotal)}
                detail={<ChangeBadge pct={insights.changePct} against={comparePeriod} />}
              />
              <StatTile
                label={`Projected for ${thisMonthName}`}
                value={formatAmountRounded(insights.projectedTotal)}
                detail={`About ${formatAmountRounded(insights.dailyAverage)} a day on everyday spending · ${prevMonth} was ${formatAmountRounded(insights.lastMonthTotal)}`}
              />
              <StatTile
                label="Today"
                value={formatAmountRounded(insights.todayTotal)}
                detail={`${formatAmountRounded(insights.last7DaysTotal)} in the last 7 days`}
              />
              <StatTile
                label="Expenses this month"
                value={String(insights.thisMonthCount)}
                detail={
                  insights.largest
                    ? `Biggest: ${formatAmount(insights.largest.amount)} on ${insights.largest.item}`
                    : 'None yet'
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
              <Section
                title="Monthly spending"
                subtitle="Last 6 months. Tap a bar for its total."
                className="lg:col-span-2"
              >
                <MonthlyTrendChart months={insights.months} />
              </Section>

              <Section title="How you paid" subtitle={`${thisMonthName}, by payment method`}>
                <BreakdownBars slices={insights.byPaymentMethod} />
              </Section>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
              <Section
                title="Where it went"
                subtitle={`${thisMonthName}, by category`}
                className="lg:col-span-2"
              >
                <BreakdownBars slices={insights.byCategory} maxRows={7} />
              </Section>

              <Section title="Highlights">
                <ul className="space-y-4 text-sm">
                  <li>
                    <p className="text-muted">Top category</p>
                    <p className="mt-0.5 text-primary">
                      {topCategory
                        ? `${topCategory.label}: ${formatAmountRounded(topCategory.total)} (${Math.round(topCategory.share * 100)}% of the month)`
                        : 'Nothing yet this month'}
                    </p>
                  </li>
                  <li>
                    <p className="text-muted">Paid most to</p>
                    <p className="mt-0.5 text-primary">
                      {insights.topPayee
                        ? `${insights.topPayee.name}: ${formatAmountRounded(insights.topPayee.total)} over ${insights.topPayee.count} ${insights.topPayee.count === 1 ? 'payment' : 'payments'}`
                        : 'Nothing yet this month'}
                    </p>
                  </li>
                  <li>
                    <p className="text-muted">Friends owe you</p>
                    <Link to="/friends" className="mt-0.5 inline-block text-primary hover:text-accent">
                      {formatAmount(totalOwed)}
                      {totalOwed > 0 ? ' · settle up' : ''}
                    </Link>
                  </li>
                  <li>
                    <p className="text-muted">Average expense</p>
                    <p className="mt-0.5 text-primary">
                      {insights.thisMonthCount
                        ? formatAmount(insights.thisMonthTotal / insights.thisMonthCount)
                        : '–'}
                    </p>
                  </li>
                </ul>
              </Section>
            </div>

            <UpcomingPayments />

            <section>
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <h2 className="text-xl font-semibold text-primary">Latest expenses</h2>
                <Link to="/expenses" className="text-sm text-accent hover:underline">
                  View all ({expenses.length})
                </Link>
              </div>
              <div className="flex flex-col gap-3 sm:gap-4">
                {expenses.slice(0, LATEST_COUNT).map((expense) => (
                  <ExpenseCard key={expense.id} expense={expense} />
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </PageLayout>
  );
}
