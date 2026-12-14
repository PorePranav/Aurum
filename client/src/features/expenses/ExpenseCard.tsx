import ExpenseMenu from './ExpenseMenu';
import type { Expense } from '../../types/types';
import { formatAmount, formatDate } from '../../utils/dates';
import { paymentLabel } from '../../utils/insights';

type ExpenseCardProps = {
  expense: Expense;
};

export default function ExpenseCard({ expense }: ExpenseCardProps) {
  const isSplit = expense.totalAmount !== null && expense.shares.length > 0;

  return (
    <div
      className="
        rounded-3xl
        border
        border-border
        bg-surface
        px-4
        py-4
        transition-all
        hover:border-accent/40
        sm:px-6
        sm:py-5
      "
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
            <h3 className="truncate text-lg font-semibold text-primary sm:text-xl">
              {expense.item}
            </h3>

            {expense.paidTo && (
              <p className="truncate text-sm text-muted">
                <span className="hidden sm:inline">· </span>
                {expense.paidTo}
              </p>
            )}
          </div>

          {expense.description && (
            <p className="mt-2 line-clamp-2 text-sm text-muted">
              {expense.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted sm:mt-4 sm:gap-x-3 sm:text-sm">
            <span>{expense.category.name}</span>
            {expense.paymentMethod && (
              <>
                <span aria-hidden="true">•</span>
                <span>{paymentLabel(expense)}</span>
              </>
            )}
            <span aria-hidden="true">•</span>
            <span>{formatDate(expense.date)}</span>
          </div>

          {isSplit && (
            <p className="mt-2 text-xs text-muted sm:text-sm">
              Split {formatAmount(expense.totalAmount!)} bill with{' '}
              {expense.shares.map((s, i) => (
                <span key={s.id}>
                  {i > 0 && ', '}
                  <span className={s.settledAt ? 'line-through opacity-70' : 'text-primary'}>
                    {s.friend.name} {formatAmount(s.amount)}
                  </span>
                </span>
              ))}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-start gap-1 sm:gap-2">
          <div className="text-right">
            <p className="text-lg font-semibold text-accent sm:text-2xl">
              {formatAmount(expense.amount)}
            </p>
            {isSplit && <p className="text-xs text-muted">your share</p>}
          </div>
          <ExpenseMenu expense={expense} />
        </div>
      </div>
    </div>
  );
}
