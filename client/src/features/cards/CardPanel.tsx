import { useState } from 'react';
import { HiChevronDown, HiChevronUp, HiOutlineCog6Tooth } from 'react-icons/hi2';

import type { CardOverview } from '../../types/types';
import Modal from '../../ui/Modal';
import { formatAmount } from '../../utils/dates';
import CapBar from './CapBar';
import CardSettingsForm from './CardSettingsForm';
import { formatRange, ghostButton, shortDate } from './cardUi';
import RewardsBox from './RewardsBox';
import StatementHistory from './StatementHistory';
import StatusChip from './StatusChip';
import { useUpdateStatement } from './useCardData';

export default function CardPanel({ data }: { data: CardOverview }) {
  const { card, current, lastBill, unpaid, rewards } = data;
  const [showHistory, setShowHistory] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const { updateStatement, isUpdating } = useUpdateStatement();
  const olderUnpaid = unpaid.filter((u) => u.end !== lastBill?.end).length;
  const billPayable = lastBill && ['due', 'overdue', 'closed'].includes(lastBill.status);

  return (
    <section className="flex flex-col gap-5 rounded-3xl border border-border bg-surface px-4 py-5 sm:px-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-xl font-semibold text-primary">{card.name}</h2>
          <p className="mt-0.5 text-xs text-muted sm:text-sm">
            Cycle ends on day {card.cycleEndDay} · bill on day {card.statementDay} · {card.dueDays} days to pay
          </p>
        </div>
        <Modal>
          <Modal.Open opens={`settings-${card.id}`}>
            <button type="button" aria-label={`${card.name} settings`} className={`${ghostButton} inline-flex items-center gap-1.5`}>
              <HiOutlineCog6Tooth className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </Modal.Open>
          <Modal.Window name={`settings-${card.id}`}>
            <CardSettingsForm card={card} />
          </Modal.Window>
        </Modal>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex min-h-36 flex-col rounded-2xl bg-elevated/60 px-4 py-3">
          <p className="text-xs text-muted sm:text-sm">Current cycle</p>
          {current ? (
            <>
              <p className="mt-1 text-2xl font-semibold text-primary">{formatAmount(current.spent)}</p>
              <p className="mt-1 text-xs text-muted sm:text-sm">{formatRange(current.start, current.end)}</p>
              <div className="mt-auto pt-2">
                <StatusChip cycle={current} />
              </div>
            </>
          ) : (
            <p className="mt-1 text-sm text-muted">No spending yet.</p>
          )}
        </div>

        <div className="flex min-h-36 flex-col rounded-2xl bg-elevated/60 px-4 py-3">
          <p className="text-xs text-muted sm:text-sm">Last bill</p>
          {lastBill ? (
            <>
              <p className="mt-1 text-2xl font-semibold text-primary">{formatAmount(lastBill.spent)}</p>
              <p className="mt-1 text-xs text-muted sm:text-sm">
                Billed {shortDate(lastBill.statementDate)} · due {shortDate(lastBill.dueDate)}
              </p>
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                <StatusChip cycle={lastBill} />
                {(billPayable || lastBill.status === 'paid') && (
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => updateStatement({ cardId: card.id, cycleEnd: lastBill.end, paid: lastBill.status !== 'paid' })}
                    className={
                      lastBill.status === 'paid'
                        ? 'text-xs text-muted hover:text-primary'
                        : 'rounded-full bg-accent px-3 py-0.5 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-60'
                    }
                  >
                    {lastBill.status === 'paid' ? 'Undo' : 'Mark paid'}
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="mt-1 text-sm text-muted">No bill yet.</p>
          )}
        </div>
      </div>

      <CapBar label="Limit used this cycle" used={current?.spent ?? 0} limit={card.creditLimit} />

      <RewardsBox key={rewards[0]?.month ?? 'none'} card={card} entries={rewards} />

      <div className="-mb-2 border-t border-border pt-3">
        <button
          type="button"
          onClick={() => setShowCurrent((s) => !s)}
          aria-expanded={showCurrent}
          className="flex w-full items-center justify-between gap-3 text-sm font-medium text-primary"
        >
          <span>
            Expenses this cycle
            <span className="font-normal text-muted"> · {current?.expenses.length ?? 0}</span>
          </span>
          {showCurrent ? (
            <HiChevronUp className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          ) : (
            <HiChevronDown className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          )}
        </button>
        {showCurrent &&
          (current?.expenses.length ? (
            <ul className="mt-2 divide-y divide-border">
              {[...current.expenses].reverse().map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 py-2 text-sm">
                  <div className="min-w-0">
                    <p className="truncate text-primary">{e.item}</p>
                    <p className="truncate text-xs text-muted">
                      {shortDate(e.date)} · {e.paidTo}
                    </p>
                  </div>
                  <p className="shrink-0 text-primary">{formatAmount(e.charged)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 py-1 text-sm text-muted">No expenses on this card yet this cycle.</p>
          ))}
      </div>

      <div className="border-t border-border pt-3">
        <button
          type="button"
          onClick={() => setShowHistory((s) => !s)}
          aria-expanded={showHistory}
          className="flex w-full items-center justify-between gap-3 text-sm font-medium text-primary"
        >
          <span>
            Past bills
            {olderUnpaid > 0 && <span className="font-normal text-danger"> · {olderUnpaid} older unpaid</span>}
          </span>
          {showHistory ? (
            <HiChevronUp className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          ) : (
            <HiChevronDown className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          )}
        </button>
        {showHistory && (
          <div className="mt-2">
            <StatementHistory card={card} />
          </div>
        )}
      </div>
    </section>
  );
}
