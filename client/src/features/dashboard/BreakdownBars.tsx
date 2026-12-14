import type { Slice } from '../../utils/insights';
import { formatAmountRounded } from '../../utils/dates';

type BreakdownBarsProps = {
  slices: Slice[];
  maxRows?: number;
  emptyText?: string;
};

function foldIntoOther(slices: Slice[], maxRows: number): Slice[] {
  if (slices.length <= maxRows) return slices;

  const kept = slices.slice(0, maxRows - 1);
  const rest = slices.slice(maxRows - 1);

  return [
    ...kept,
    {
      key: '__other',
      label: `Other (${rest.length})`,
      total: rest.reduce((s, r) => s + r.total, 0),
      share: rest.reduce((s, r) => s + r.share, 0),
    },
  ];
}

export default function BreakdownBars({
  slices,
  maxRows = 6,
  emptyText = 'Nothing yet this month',
}: BreakdownBarsProps) {
  if (!slices.length) return <p className="text-sm text-muted">{emptyText}</p>;

  const rows = foldIntoOther(slices, maxRows);
  const max = Math.max(...rows.map((r) => r.total));

  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.key} title={`${row.label}: ${Math.round(row.share * 100)}% of this month`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-primary">{row.label}</span>
            <span className="shrink-0 text-xs text-muted">
              {Math.round(row.share * 100)}%
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2.5 flex-1">
              <div
                className="h-full rounded-r-[4px] bg-accent"
                style={{ width: `${Math.max((row.total / max) * 100, 1)}%` }}
              />
            </div>
            <span className="w-20 shrink-0 text-right text-sm font-medium text-primary">
              {formatAmountRounded(row.total)}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
