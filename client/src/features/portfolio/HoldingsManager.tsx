import { useState, type FormEvent } from 'react';

import type { Holding, HoldingPayload } from '../../types/types';
import { ghostButton, primaryButton, smallInputClass } from '../cards/cardUi';
import { holdingTypes, typeLabels } from './portfolioUtils';
import { useCreateHolding, useUpdateHolding } from './usePortfolio';

const empty: HoldingPayload = { name: '', type: 'MUTUAL_FUNDS', note: '' };

function HoldingFields({ initial, submitLabel, busy, onSubmit, onCancel }: {
  initial: HoldingPayload;
  submitLabel: string;
  busy: boolean;
  onSubmit: (value: HoldingPayload, reset: () => void) => void;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState(initial);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSubmit({ name: form.name.trim(), type: form.type, note: form.note?.trim() || null }, () => setForm(empty));
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-2 sm:grid-cols-[2fr_1.3fr_2fr_auto]">
      <input
        required
        maxLength={60}
        value={form.name}
        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        placeholder="Name"
        aria-label="Holding name"
        className={smallInputClass}
      />
      <select
        value={form.type}
        onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as HoldingPayload['type'] }))}
        aria-label="Holding type"
        className={smallInputClass}
      >
        {holdingTypes.map((t) => (
          <option key={t} value={t}>
            {typeLabels[t]}
          </option>
        ))}
      </select>
      <input
        maxLength={80}
        value={form.note ?? ''}
        onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
        placeholder="Note (optional)"
        aria-label="Note"
        className={`${smallInputClass} col-span-2 sm:col-span-1`}
      />
      <div className="col-span-2 flex justify-end gap-2 sm:col-span-1">
        {onCancel && (
          <button type="button" onClick={onCancel} className={ghostButton}>
            Cancel
          </button>
        )}
        <button type="submit" disabled={busy || !form.name.trim()} className={primaryButton}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

function HoldingItem({ holding }: { holding: Holding }) {
  const [editing, setEditing] = useState(false);
  const { updateHolding, isUpdating } = useUpdateHolding();

  if (editing)
    return (
      <li className="py-3">
        <HoldingFields
          initial={{ name: holding.name, type: holding.type, note: holding.note ?? '' }}
          submitLabel="Save"
          busy={isUpdating}
          onSubmit={(value) => updateHolding({ id: holding.id, ...value }, { onSuccess: () => setEditing(false) })}
          onCancel={() => setEditing(false)}
        />
      </li>
    );

  return (
    <li className={`flex items-center justify-between gap-3 py-3 ${holding.archived ? 'opacity-60' : ''}`}>
      <div className="min-w-0">
        <p className="truncate text-primary">{holding.name}</p>
        <p className="truncate text-xs text-muted">
          {[typeLabels[holding.type], holding.note, holding.archived && 'Hidden'].filter(Boolean).join(' · ')}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button type="button" onClick={() => setEditing(true)} className={ghostButton}>
          Edit
        </button>
        <button
          type="button"
          disabled={isUpdating}
          onClick={() => updateHolding({ id: holding.id, archived: !holding.archived })}
          className={ghostButton}
        >
          {holding.archived ? 'Show' : 'Hide'}
        </button>
      </div>
    </li>
  );
}

export default function HoldingsManager({ holdings }: { holdings: Holding[]; onCloseModal?: () => void }) {
  const { createHolding, isCreating } = useCreateHolding();
  const sorted = [...holdings].sort((a, b) => Number(a.archived) - Number(b.archived));

  return (
    <div className="space-y-5">
      <div>
        <h2 className="pr-10 text-2xl font-semibold text-primary">Holdings</h2>
        <p className="mt-1 text-sm text-muted">Hide a holding you have closed. Its past values stay in your history.</p>
      </div>

      <ul className="divide-y divide-border">
        {sorted.map((h) => (
          <HoldingItem key={h.id} holding={h} />
        ))}
      </ul>

      <div className="space-y-2 rounded-2xl bg-elevated/60 px-4 py-3">
        <p className="text-sm font-medium text-primary">Add a holding</p>
        <HoldingFields
          initial={empty}
          submitLabel="Add"
          busy={isCreating}
          onSubmit={(value, reset) => createHolding(value, { onSuccess: reset })}
        />
      </div>
    </div>
  );
}
