import { useEffect, useRef, useState, type PointerEvent } from 'react';

import type { Snapshot } from '../../types/types';
import { formatAmountCompact, formatAmountRounded } from '../../utils/dates';
import Delta from './Delta';
import { monthIndex, monthName, pctChange, shortMonth, totalOf } from './portfolioUtils';

const HEIGHT = 200;
const PAD = { top: 12, right: 12, bottom: 24, left: 52 };

function niceMax(value: number) {
  if (value <= 0) return 1000;
  const exp = 10 ** Math.floor(Math.log10(value));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => s * exp >= value) ?? 10;
  return step * exp;
}

export default function NetWorthChart({ snapshots }: { snapshots: Snapshot[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const points = snapshots.map((s) => ({ month: s.month, total: totalOf(s), index: monthIndex(s.month) }));
  const first = points[0]?.index ?? 0;
  const span = Math.max((points.at(-1)?.index ?? 0) - first, 1);
  const max = niceMax(Math.max(...points.map((p) => p.total)));
  const plotW = Math.max(width - PAD.left - PAD.right, 0);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (index: number) => PAD.left + ((index - first) / span) * plotW;
  const y = (total: number) => PAD.top + plotH - (total / max) * plotH;

  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.index)},${y(p.total)}`).join(' ');
  const area = points.length ? `${line} L${x(points.at(-1)!.index)},${y(0)} L${x(first)},${y(0)} Z` : '';
  const ticks = [0, max / 2, max];

  const labels: number[] = [];
  points.forEach((p, i) => {
    const isEdge = i === 0 || i === points.length - 1;
    const isJan = p.month.endsWith('-01');
    if (!isEdge && !isJan) return;
    const last = labels.at(-1);
    if (last !== undefined && x(p.index) - x(points[last].index) < 48) {
      if (i === points.length - 1) labels[labels.length - 1] = i;
      return;
    }
    labels.push(i);
  });

  function onMove(e: PointerEvent<SVGSVGElement>) {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    let nearest = 0;
    points.forEach((p, i) => {
      if (Math.abs(x(p.index) - px) < Math.abs(x(points[nearest].index) - px)) nearest = i;
    });
    setActive(nearest);
  }

  const shown = active ?? points.length - 1;
  const point = points[shown];
  const tipLeft = point ? Math.min(Math.max(x(point.index), PAD.left + 70), width - 70) : 0;

  return (
    <div ref={ref} className="relative select-none">
      {point && width > 0 && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-border bg-elevated px-3 py-1.5 text-center text-xs shadow-lg shadow-black/30"
          style={{ left: tipLeft }}
        >
          <p className="whitespace-nowrap text-muted">{monthName(point.month)}</p>
          <p className="text-sm font-semibold text-primary">{formatAmountRounded(point.total)}</p>
          {shown > 0 && <Delta pct={pctChange(point.total, points[shown - 1].total)} />}
        </div>
      )}

      <svg
        width={width}
        height={HEIGHT + 56}
        viewBox={`0 -56 ${width} ${HEIGHT + 56}`}
        className="block touch-pan-y"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setActive(null)}
        role="img"
        aria-label={`Net worth chart, ${points.length} months`}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="stroke-border/60" strokeWidth={1} />
            <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[11px]">
              {t === 0 ? '₹0' : formatAmountCompact(t)}
            </text>
          </g>
        ))}

        {labels.map((i) => (
          <text
            key={points[i].month}
            x={x(points[i].index)}
            y={HEIGHT - 4}
            textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}
            className="fill-muted text-[11px]"
          >
            {shortMonth(points[i].month)}
          </text>
        ))}

        <path d={area} className="fill-accent/10" />
        <path d={line} fill="none" className="stroke-accent" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {point && (
          <>
            <line x1={x(point.index)} x2={x(point.index)} y1={-8} y2={y(0)} className="stroke-muted/50" strokeWidth={1} strokeDasharray="3 3" />
            <circle cx={x(point.index)} cy={y(point.total)} r={5} className="fill-accent stroke-surface" strokeWidth={2} />
          </>
        )}
      </svg>

    </div>
  );
}
