import { HiOutlinePlus, HiOutlineSquares2X2 } from 'react-icons/hi2';

import StatTile from '../features/dashboard/StatTile';
import BreakdownBars from '../features/dashboard/BreakdownBars';
import Section from '../features/dashboard/Section';
import { ghostButton, primaryButton } from '../features/cards/cardUi';
import Delta from '../features/portfolio/Delta';
import HoldingsList from '../features/portfolio/HoldingsList';
import HoldingsManager from '../features/portfolio/HoldingsManager';
import NetWorthChart from '../features/portfolio/NetWorthChart';
import SnapshotForm from '../features/portfolio/SnapshotForm';
import SnapshotHistory from '../features/portfolio/SnapshotHistory';
import {
  allocationByType,
  currentMonth,
  holdingRows,
  monthName,
  pctChange,
  totalOf,
  yearAgo,
} from '../features/portfolio/portfolioUtils';
import { usePortfolio } from '../features/portfolio/usePortfolio';
import PageLayout from '../styles/PageLayout';
import Modal from '../ui/Modal';
import SpinnerMini from '../ui/SpinnerMini';
import { formatAmountRounded } from '../utils/dates';

function signed(amount: number) {
  return `${amount < 0 ? '−' : '+'}${formatAmountRounded(Math.abs(amount))}`;
}

export default function Portfolio() {
  const { holdings, snapshots, isPending, error } = usePortfolio();
  const month = currentMonth();
  const latest = snapshots.at(-1);
  const previous = snapshots.at(-2);
  const baseline = yearAgo(snapshots);
  const total = latest ? totalOf(latest) : 0;
  const rows = latest ? holdingRows(holdings, latest, previous) : [];
  const hasThisMonth = latest?.month === month;

  return (
    <PageLayout>
      <Modal>
        <div className="mx-auto w-full max-w-6xl">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
            <div>
              <h1 className="text-3xl font-semibold tracking-wide text-primary sm:text-4xl">Portfolio</h1>
              <p className="mt-2 text-muted">Your net worth, one snapshot a month.</p>
            </div>
            {!isPending && !error && (
              <div className="flex gap-2">
                <Modal.Open opens="holdings">
                  <button type="button" className={`${ghostButton} inline-flex items-center gap-1.5`}>
                    <HiOutlineSquares2X2 className="h-4 w-4" aria-hidden="true" />
                    Holdings
                  </button>
                </Modal.Open>
                <Modal.Open opens="snapshot-new">
                  <button type="button" className={`${primaryButton} inline-flex items-center gap-1.5`}>
                    <HiOutlinePlus className="h-4 w-4" aria-hidden="true" />
                    {hasThisMonth ? `Edit ${monthName(month).split(' ')[0]}` : `Update ${monthName(month).split(' ')[0]}`}
                  </button>
                </Modal.Open>
              </div>
            )}
          </div>

          <Modal.Window name="holdings">
            <HoldingsManager holdings={holdings} />
          </Modal.Window>
          <Modal.Window name="snapshot-new">
            <SnapshotForm holdings={holdings} snapshots={snapshots} initialMonth={month} />
          </Modal.Window>

          {isPending ? (
            <SpinnerMini />
          ) : error ? (
            <p className="text-danger">Could not load your portfolio: {error.message}</p>
          ) : !latest ? (
            <Section title="No snapshots yet">
              <p className="text-sm text-muted">
                Add your holdings, then save a snapshot of what each is worth. Do it once a month to see your net worth grow.
              </p>
            </Section>
          ) : (
            <div className="space-y-4 sm:space-y-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                <StatTile label="Net worth" value={formatAmountRounded(total)} detail={`As of ${monthName(latest.month)}`} />
                <StatTile
                  label="Since last snapshot"
                  value={previous ? signed(total - totalOf(previous)) : '–'}
                  detail={
                    previous ? (
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        <Delta pct={pctChange(total, totalOf(previous))} /> vs {monthName(previous.month)}
                      </span>
                    ) : (
                      'Nothing to compare with yet'
                    )
                  }
                />
                <StatTile
                  label="Over the year"
                  value={baseline && baseline !== latest ? signed(total - totalOf(baseline)) : '–'}
                  detail={
                    baseline && baseline !== latest ? (
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        <Delta pct={pctChange(total, totalOf(baseline))} /> vs {monthName(baseline.month)}
                      </span>
                    ) : (
                      'Nothing to compare with yet'
                    )
                  }
                />
              </div>

              <Section title="Net worth" subtitle={`${monthName(snapshots[0].month)} to ${monthName(latest.month)}`}>
                <NetWorthChart snapshots={snapshots} />
              </Section>

              <Section
                title="Holdings"
                subtitle={previous ? `${monthName(latest.month)}, change vs ${monthName(previous.month)}` : monthName(latest.month)}
              >
                <HoldingsList rows={rows} />
              </Section>

              <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
                <Section title="Allocation" subtitle="By type" className="h-full">
                  <BreakdownBars slices={allocationByType(rows)} maxRows={10} />
                </Section>
                <Section title="History" subtitle="Tap a month to edit it" className="flex h-full flex-col">
                  <SnapshotHistory holdings={holdings} snapshots={snapshots} />
                </Section>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </PageLayout>
  );
}
