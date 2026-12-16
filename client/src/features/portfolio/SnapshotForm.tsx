import { useState, type FormEvent } from 'react';

import type { Holding, Snapshot } from '../../types/types';
import { formatAmountRounded } from '../../utils/dates';
import { ghostButton, primaryButton, smallInputClass } from '../cards/cardUi';
import Delta from './Delta';
import { monthName, pctChange, previousFor, totalOf } from './portfolioUtils';
import { useDeleteSnapshot, useSaveSnapshot } from './usePortfolio';

type Props = { holdings: Holding[]; snapshots: Snapshot[]; initialMonth: string; onCloseModal?: () => void };

export default function SnapshotForm({ holdings, snapshots, initialMonth, onCloseModal }: Props) {
  const [month, setMonth] = useState(initialMonth);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="pr-10 text-2xl font-semibold text-primary">Monthly snapshot</h2>
        <p className="mt-1 text-sm text-muted">What each holding is worth right now. Values start from your last snapshot.</p>
      </div>
      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-muted sm:text-sm">Month</span>
        <input
          type="month"
          required
          value={month}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
          className={`${smallInputClass} sm:max-w-56 [color-scheme:dark]`}
        />
      </label>
      <SnapshotFields key={month} month={month} holdings={holdings} snapshots={snapshots} onDone={onCloseModal} />
    </div>
  );
}

function SnapshotFields({ month, holdings, snapshots, onDone }: { month: string; holdings: Holding[]; snapshots: Snapshot[]; onDone?: () => void }) {
  const existing = snapshots.find((s) => s.month === month);
  const previous = previousFor(snapshots, month);
  const rows = holdings.filter((h) => !h.archived || existing?.values[h.id] !== undefined);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(rows.map((h) => [h.id, String(existing?.values[h.id] ?? previous?.values[h.id] ?? '')])),
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { saveSnapshot, isSaving } = useSaveSnapshot();
  const { deleteSnapshot, isDeleting } = useDeleteSnapshot();

  const filled = rows.filter((h) => values[h.id] !== '' && !Number.isNaN(Number(values[h.id])));
  const total = filled.reduce((s, h) => s + Number(values[h.id]), 0);
  const busy = isSaving || isDeleting;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    saveSnapshot({ month, values: filled.map((h) => ({ holdingId: h.id, amount: Number(values[h.id]) })) }, { onSuccess: onDone });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <p className="text-xs text-muted">
        {existing ? `Editing ${monthName(month)}.` : `New snapshot for ${monthName(month)}.`}
        {previous && ` Hints show ${monthName(previous.month)}.`}
      </p>

      <ul className="divide-y divide-border">
        {rows.map((h) => {
          const before = previous?.values[h.id];
          return (
            <li key={h.id} className="flex items-center justify-between gap-3 py-2.5">
              <label htmlFor={`value-${h.id}`} className="min-w-0">
                <span className="block truncate text-sm text-primary">{h.name}</span>
                <span className="block truncate text-xs text-muted">
                  {before !== undefined ? `Was ${formatAmountRounded(before)}` : 'No earlier value'}
                </span>
              </label>
              <div className="w-36 shrink-0 sm:w-44">
                <input
                  id={`value-${h.id}`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={values[h.id]}
                  onChange={(e) => setValues((v) => ({ ...v, [h.id]: e.target.value }))}
                  onFocus={(e) => e.target.select()}
                  placeholder="₹"
                  className={`${smallInputClass} text-right`}
                />
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex items-baseline justify-between gap-3 rounded-2xl bg-elevated/60 px-4 py-3">
        <span className="text-sm text-muted">Net worth</span>
        <span className="text-right">
          <span className="block text-lg font-semibold text-accent">{formatAmountRounded(total)}</span>
          {previous && <Delta pct={pctChange(total, totalOf(previous))} className="text-xs" />}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {existing ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => (confirmDelete ? deleteSnapshot(month, { onSuccess: onDone }) : setConfirmDelete(true))}
            className={`${ghostButton} ${confirmDelete ? 'border-danger/50 text-danger' : ''}`}
          >
            {confirmDelete ? 'Tap again to delete' : 'Delete month'}
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-3">
          <button type="button" onClick={onDone} disabled={busy} className={ghostButton}>
            Cancel
          </button>
          <button type="submit" disabled={busy || !filled.length} className={primaryButton}>
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </form>
  );
}
