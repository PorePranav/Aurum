import { useState } from 'react';

import { formatAmountCompact, formatAmountRounded } from '../../utils/dates';

export type ColumnPoint = { key: string; label: string; total: number };

type ColumnChartProps = {
  points: ColumnPoint[];
  highlightIndex?: number | null;
  caption: string;
};

const PLOT_HEIGHT = 160;

function niceMax(value: number) {
  if (value <= 0) return 1000;
  const exp = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 4, 5, 10].find((s) => s * exp >= value) ?? 10;
  return step * exp;
}

export default function ColumnChart({
  points,
  highlightIndex = null,
  caption,
}: ColumnChartProps) {
  const [active, setActive] = useState<number | null>(null);

  const max = niceMax(Math.max(...points.map((m) => m.total)));
  const ticks = [max, max / 2, 0];
  const current = highlightIndex;

  return (
    <div>
      <div className="flex gap-2">
        <div
          className="relative w-12 shrink-0 text-right text-xs text-muted"
          style={{ height: PLOT_HEIGHT }}
          aria-hidden="true"
        >
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: PLOT_HEIGHT - (t / max) * PLOT_HEIGHT }}
            >
              {t === 0 ? '₹0' : formatAmountCompact(t)}
            </span>
          ))}
        </div>

        <div className="relative flex-1" style={{ height: PLOT_HEIGHT }}>
          {ticks.map((t) => (
            <div
              key={t}
              className="absolute inset-x-0 h-px bg-border/60"
              style={{ top: PLOT_HEIGHT - (t / max) * PLOT_HEIGHT }}
              aria-hidden="true"
            />
          ))}

          <div className="absolute inset-0 flex items-end justify-around">
            {points.map((m, i) => {
              const height = (m.total / max) * PLOT_HEIGHT;
              const showLabel = i === current || i === active;

              return (
                <button
                  key={m.key}
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  onClick={() => setActive(active === i ? null : i)}
                  aria-label={`${m.label}: ${formatAmountRounded(m.total)}`}
                  className="relative flex h-full flex-1 items-end justify-center outline-none"
                >
                  {showLabel && (
                    <span
                      className="absolute whitespace-nowrap rounded-lg bg-elevated px-2 py-0.5 text-xs font-medium text-primary"
                      style={{ bottom: Math.min(height + 6, PLOT_HEIGHT - 4) }}
                    >
                      {formatAmountRounded(m.total)}
                    </span>
                  )}
                  <span
                    className={`block w-full max-w-6 rounded-t-[4px] bg-accent transition-opacity ${
                      active !== null && active !== i ? 'opacity-50' : ''
                    }`}
                    style={{ height: Math.max(height, m.total > 0 ? 2 : 0) }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="ml-14 mt-2 flex justify-around text-xs text-muted" aria-hidden="true">
        {points.map((m, i) => (
          <span key={m.key} className={`flex-1 text-center ${i === current ? 'text-primary' : ''}`}>
            {m.label}
          </span>
        ))}
      </div>

      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {points.map((m) => (
            <tr key={m.key}>
              <th scope="row">{m.label}</th>
              <td>{formatAmountRounded(m.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
