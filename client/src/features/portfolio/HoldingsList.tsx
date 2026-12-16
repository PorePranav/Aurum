import { formatAmountRounded } from '../../utils/dates';
import Delta from './Delta';
import { typeDescriptions, type HoldingRow } from './portfolioUtils';

const columns = 'sm:grid sm:grid-cols-[minmax(0,1fr)_5rem_6rem_8rem] sm:items-center sm:gap-4';

export default function HoldingsList({ rows }: { rows: HoldingRow[] }) {
  if (!rows.length) return <p className="text-sm text-muted">No values for this month yet.</p>;

  return (
    <div>
      <div className={`hidden pb-2 text-xs text-muted ${columns}`}>
        <span>Holding</span>
        <span className="text-right">Share</span>
        <span className="text-right">Change</span>
        <span className="text-right">Value</span>
      </div>
      <ul className="divide-y divide-border sm:border-t sm:border-border">
        {rows.map(({ holding, amount, share, change }) => (
          <li key={holding.id} className={`flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0 sm:first:pt-3 ${columns}`}>
            <div className="min-w-0">
              <p className="truncate text-primary">{holding.name}</p>
              <p className="mt-0.5 truncate text-xs text-muted">
                {[typeDescriptions[holding.type], holding.note].filter(Boolean).join(' · ')}
              </p>
            </div>
            <span className="hidden text-right text-sm text-muted sm:block">{(share * 100).toFixed(1)}%</span>
            <span className="hidden text-right text-sm sm:block">
              <Delta pct={change} />
            </span>
            <div className="shrink-0 text-right">
              <p className="font-semibold text-primary">{formatAmountRounded(amount)}</p>
              <p className="mt-0.5 flex items-center justify-end gap-2 text-xs sm:hidden">
                <span className="text-muted">{(share * 100).toFixed(1)}%</span>
                <Delta pct={change} />
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
