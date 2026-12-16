import { useState } from 'react';
import { HiChevronDown, HiChevronUp } from 'react-icons/hi2';

import type { CardConfig, Statement } from '../../types/types';
import SpinnerMini from '../../ui/SpinnerMini';
import { formatAmount } from '../../utils/dates';
import { formatRange, ghostButton, shortDate } from './cardUi';
import CorrectionField from './CorrectionField';
import StatusChip from './StatusChip';
import { useStatements, useUpdateStatement } from './useCardData';

function StatementRow({ card, statement }: { card: CardConfig; statement: Statement }) {
  const [open, setOpen] = useState(false);
  const { updateStatement, isUpdating } = useUpdateStatement();
  const payable = ['due', 'overdue', 'closed'].includes(statement.status);

  return (
    <li className="py-3">
      <div className="flex items-start justify-between gap-3">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-w-0 flex-1 items-start gap-2 text-left">
          {open ? (
            <HiChevronUp className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          ) : (
            <HiChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          )}
          <span className="min-w-0">
            <span className="block text-primary">{formatRange(statement.start, statement.end)}</span>
            <span className="mt-0.5 block text-xs text-muted">
              Billed {shortDate(statement.statementDate)} · due {shortDate(statement.dueDate)}
            </span>
          </span>
        </button>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="font-semibold text-primary">{formatAmount(statement.spent)}</span>
          <StatusChip cycle={statement} />
        </div>
      </div>

      {open && (
        <div className="mt-3 space-y-2 rounded-2xl bg-elevated/50 px-3 py-2 sm:ml-6">
          {statement.expenses.length > 0 ? (
            <ul className="divide-y divide-border">
              {statement.expenses.map((e) => (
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
            <p className="py-1 text-sm text-muted">No expenses on this card in this cycle.</p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
            <CorrectionField
              label="Bill amount"
              value={statement.spent}
              corrected={statement.actualAmount !== null}
              disabled={isUpdating}
              onSave={(actualAmount) => updateStatement({ cardId: card.id, cycleEnd: statement.end, actualAmount })}
            />
            {(payable || statement.status === 'paid') && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => updateStatement({ cardId: card.id, cycleEnd: statement.end, paid: statement.status !== 'paid' })}
                className={ghostButton}
              >
                {statement.status === 'paid' ? 'Mark unpaid' : 'Mark paid'}
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

export default function StatementHistory({ card }: { card: CardConfig }) {
  const { statements, isPending } = useStatements(card.id);

  if (isPending) return <SpinnerMini />;
  if (!statements.length) return <p className="py-2 text-sm text-muted">No bills yet.</p>;

  return (
    <ul className="divide-y divide-border">
      {statements.map((s) => (
        <StatementRow key={s.end} card={card} statement={s} />
      ))}
    </ul>
  );
}
