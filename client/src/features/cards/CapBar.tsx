import { formatAmountRounded } from '../../utils/dates';

type CapBarProps = { label: string; used: number; limit: number };

export default function CapBar({ label, used, limit }: CapBarProps) {
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
  const tone = pct >= 90 ? 'bg-danger' : pct >= 70 ? 'bg-warning' : 'bg-accent';
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-xs sm:text-sm">
        <span className="truncate text-muted">{label}</span>
        <span className="shrink-0 text-primary">
          {formatAmountRounded(used)} / {formatAmountRounded(limit)}
          <span className="text-muted"> · {Math.round(pct)}%</span>
        </span>
      </div>
      <div
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-elevated"
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
