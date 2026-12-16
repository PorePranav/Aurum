import type { Holding, Snapshot } from '../../types/types';
import Modal from '../../ui/Modal';
import { formatAmountRounded } from '../../utils/dates';
import Delta from './Delta';
import { monthName, pctChange, totalOf } from './portfolioUtils';
import SnapshotForm from './SnapshotForm';

export default function SnapshotHistory({ holdings, snapshots }: { holdings: Holding[]; snapshots: Snapshot[] }) {
  const rows = snapshots
    .map((s, i) => ({ month: s.month, total: totalOf(s), change: i ? pctChange(totalOf(s), totalOf(snapshots[i - 1])) : null }))
    .reverse();

  return (
    <div className="relative min-h-0 flex-1">
      <ul className="max-h-96 divide-y divide-border overflow-y-auto pr-2 [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin] lg:absolute lg:inset-0 lg:max-h-none">
        {rows.map((r) => (
          <li key={r.month} className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
            <Modal.Open opens={`snapshot-${r.month}`}>
              <button type="button" className="min-w-0 text-left text-primary underline-offset-4 hover:text-accent hover:underline">
                {monthName(r.month)}
              </button>
            </Modal.Open>
            <Modal.Window name={`snapshot-${r.month}`}>
              <SnapshotForm holdings={holdings} snapshots={snapshots} initialMonth={r.month} />
            </Modal.Window>
            <div className="flex shrink-0 items-center gap-3 text-sm">
              {r.change !== null && <Delta pct={r.change} className="text-xs" />}
              <span className="w-24 text-right font-medium text-primary">{formatAmountRounded(r.total)}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
