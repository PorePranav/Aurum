import { useState, type FormEvent } from 'react';

import type { CardConfig, RewardEntry } from '../../types/types';
import { formatAmount, todayDateOnly } from '../../utils/dates';
import { ghostButton, smallInputClass } from './cardUi';
import { useSaveRewards } from './useCardData';

const monthName = (month: string) =>
  new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date(`${month}-01T00:00:00`));

const points = (n: number) => Math.round(n).toLocaleString('en-IN');

export default function RewardsBox({ card, entries }: { card: CardConfig; entries: RewardEntry[] }) {
  const isPoints = card.rewardType === 'POINTS';
  const month = todayDateOnly().slice(0, 7);
  const thisMonth = entries.find((e) => e.month === month);
  const latest = entries[0];
  const previous = entries.find((e) => e.month < (latest?.month ?? month));
  const [value, setValue] = useState(thisMonth ? String(thisMonth.value) : '');
  const [redeemed, setRedeemed] = useState(latest?.redeemed ? String(latest.redeemed) : '');
  const { saveRewards, isSaving } = useSaveRewards();

  const show = (n: number) => (isPoints ? points(n) : formatAmount(n));
  const change = latest && previous ? latest.value - previous.value : null;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (value === '') return;
    saveRewards({ cardId: card.id, month, value: Number(value), redeemed: isPoints && redeemed !== '' ? Number(redeemed) : null });
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-muted">{isPoints ? 'Reward points' : 'Cashback received so far'}</p>
        <p className="text-lg font-semibold text-accent">{latest ? show(latest.value) : '–'}</p>
      </div>
      <p className="text-xs text-muted">
        {latest
          ? [
              `As of ${monthName(latest.month)}`,
              change !== null && `${change >= 0 ? '+' : '−'}${show(Math.abs(change))} since ${monthName(previous!.month)}`,
              isPoints && latest.redeemed ? `${points(latest.redeemed)} redeemed so far` : null,
            ]
              .filter(Boolean)
              .join(' · ')
          : 'Nothing added yet'}
      </p>
      <form onSubmit={submit} className="mt-auto space-y-2">
        <p className="text-xs font-medium text-muted">Update for {monthName(month)}</p>
        <div className="flex gap-2">
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step={isPoints ? '1' : '0.01'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={isPoints ? 'Points now' : 'Total cashback (₹)'}
            aria-label={isPoints ? 'Reward points now' : 'Total cashback received'}
            className={smallInputClass}
          />
          {isPoints && (
            <input
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={redeemed}
              onChange={(e) => setRedeemed(e.target.value)}
              placeholder="Redeemed so far"
              aria-label="Points redeemed so far"
              className={smallInputClass}
            />
          )}
          <button type="submit" disabled={isSaving || value === ''} className={`${ghostButton} shrink-0`}>
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
