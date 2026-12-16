import { Link } from 'react-router-dom';

import { shortDate } from '../cards/cardUi';
import StatusChip from '../cards/StatusChip';
import { useCardsOverview } from '../cards/useCardData';
import { formatAmount } from '../../utils/dates';
import Section from './Section';

export default function UpcomingPayments() {
  const { cards } = useCardsOverview();
  if (!cards.length) return null;

  return (
    <Section
      title="Upcoming card payments"
      action={
        <Link to="/cards" className="text-sm text-accent hover:underline">
          Cards
        </Link>
      }
    >
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {cards.map(({ card, current, unpaid }) => {
          const bill = [...unpaid].sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
          return (
            <li key={card.id} className="rounded-2xl bg-elevated/60 px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <p className="truncate font-medium text-primary">{card.name}</p>
                {bill ? <StatusChip cycle={bill} /> : current && <StatusChip cycle={current} />}
              </div>
              {bill ? (
                <p className="mt-1 text-sm text-muted">
                  <span className="text-xl font-semibold text-primary">{formatAmount(bill.spent)}</span> due {shortDate(bill.dueDate)}
                  {unpaid.length > 1 && ` · ${unpaid.length - 1} more unpaid`}
                </p>
              ) : (
                <p className="mt-1 text-sm text-muted">
                  Nothing due.{' '}
                  {current && (
                    <>
                      {formatAmount(current.spent)} so far, billed {shortDate(current.statementDate)}
                    </>
                  )}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
