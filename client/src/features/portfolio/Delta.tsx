import { HiArrowDown, HiArrowUp, HiMinus } from 'react-icons/hi2';

import { formatPct } from './portfolioUtils';

export default function Delta({ pct, className = '' }: { pct: number | null; className?: string }) {
  if (pct === null) return <span className={`text-muted ${className}`}>New</span>;
  const flat = Math.abs(pct) < 0.05;
  const Icon = flat ? HiMinus : pct > 0 ? HiArrowUp : HiArrowDown;
  const tone = flat ? 'text-muted' : pct > 0 ? 'text-success' : 'text-danger';

  return (
    <span className={`inline-flex items-center gap-0.5 font-medium ${tone} ${className}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {flat ? '0%' : formatPct(pct)}
    </span>
  );
}
