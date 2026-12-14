import type { ReactNode } from 'react';

type StatTileProps = {
  label: string;
  value: string;
  detail?: ReactNode;
};

export default function StatTile({ label, value, detail }: StatTileProps) {
  return (
    <div className="rounded-3xl border border-border bg-surface px-4 py-4 sm:px-6 sm:py-5">
      <p className="text-xs text-muted sm:text-sm">{label}</p>
      <p className="mt-1 text-xl font-semibold text-primary sm:text-3xl">
        {value}
      </p>
      {detail && <div className="mt-2 text-xs text-muted sm:text-sm">{detail}</div>}
    </div>
  );
}
