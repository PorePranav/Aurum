import { HiArrowDown, HiArrowUp, HiMinus } from 'react-icons/hi2';

type ChangeBadgeProps = {
  pct: number | null;
  against: string;
};

export default function ChangeBadge({ pct, against }: ChangeBadgeProps) {
  if (pct === null)
    return <span>Nothing to compare with in {against} yet</span>;

  const rounded = Math.round(Math.abs(pct));

  if (rounded === 0)
    return (
      <span className="inline-flex items-center gap-1">
        <HiMinus className="h-4 w-4" aria-hidden="true" />
        Same as {against}
      </span>
    );

  const up = pct > 0;
  const Icon = up ? HiArrowUp : HiArrowDown;

  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span
        className={`inline-flex items-center gap-0.5 font-semibold ${
          up ? 'text-danger' : 'text-success'
        }`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
        {rounded}% {up ? 'more' : 'less'}
      </span>
      <span>than {against}</span>
    </span>
  );
}
