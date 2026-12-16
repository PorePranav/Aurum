import { useState, type FormEvent } from 'react';

import type { CardConfig, CardSettingsPayload } from '../../types/types';
import { ghostButton, primaryButton, smallInputClass } from './cardUi';
import { useUpdateCard } from './useCardData';

const fields: { key: 'cycleEndDay' | 'statementDay' | 'dueDays'; label: string; min: number; max: number }[] = [
  { key: 'cycleEndDay', label: 'Cycle ends on day', min: 1, max: 31 },
  { key: 'statementDay', label: 'Bill generated on day', min: 1, max: 31 },
  { key: 'dueDays', label: 'Days to pay after bill', min: 0, max: 60 },
];

export default function CardSettingsForm({ card, onCloseModal }: { card: CardConfig; onCloseModal?: () => void }) {
  const { updateCard, isSaving } = useUpdateCard();
  const [form, setForm] = useState<Record<keyof CardSettingsPayload, string>>({
    cycleEndDay: String(card.cycleEndDay),
    statementDay: String(card.statementDay),
    dueDays: String(card.dueDays),
    creditLimit: String(card.creditLimit),
  });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    updateCard(
      {
        cardId: card.id,
        settings: {
          cycleEndDay: Number(form.cycleEndDay),
          statementDay: Number(form.statementDay),
          dueDays: Number(form.dueDays),
          creditLimit: Number(form.creditLimit || 0),
        },
      },
      { onSuccess: onCloseModal },
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div>
        <h2 className="pr-10 text-2xl font-semibold text-primary">{card.name}</h2>
        <p className="mt-1 text-sm text-muted">Billing cycle and credit limit</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {fields.map(({ key, label, min, max }) => (
          <label key={key} className="space-y-1.5">
            <span className="text-xs font-medium text-muted sm:text-sm">{label}</span>
            <input
              type="number"
              inputMode="numeric"
              min={min}
              max={max}
              required
              value={form[key]}
              onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              className={smallInputClass}
            />
          </label>
        ))}
      </div>
      <p className="text-xs text-muted">
        Spends up to and including day {form.cycleEndDay || '–'} go on that month’s bill. Short months use their last day.
      </p>

      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-muted sm:text-sm">Credit limit (₹)</span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          required
          value={form.creditLimit}
          onChange={(e) => setForm((f) => ({ ...f, creditLimit: e.target.value }))}
          className={`${smallInputClass} sm:max-w-48`}
        />
      </label>

      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCloseModal} disabled={isSaving} className={ghostButton}>
          Cancel
        </button>
        <button type="submit" disabled={isSaving} className={primaryButton}>
          {isSaving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  );
}
