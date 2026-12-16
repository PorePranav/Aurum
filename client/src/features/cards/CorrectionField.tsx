import { useState, type FormEvent } from 'react';

import { formatAmount } from '../../utils/dates';
import { ghostButton, smallInputClass } from './cardUi';

type CorrectionFieldProps = {
  label: string;
  value: number;
  corrected: boolean;
  disabled?: boolean;
  onSave: (value: number | null) => void;
};

export default function CorrectionField({ label, value, corrected, disabled, onSave }: CorrectionFieldProps) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (text === '' || Number(text) < 0) return;
    onSave(Number(text));
    setEditing(false);
  }

  if (editing)
    return (
      <form onSubmit={submit} className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">{label}</span>
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={label}
          className={`${smallInputClass} max-w-36`}
        />
        <button type="submit" disabled={disabled || text === ''} className={ghostButton}>
          Save
        </button>
        <button type="button" onClick={() => setEditing(false)} className="text-xs text-muted hover:text-primary sm:text-sm">
          Cancel
        </button>
      </form>
    );

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
      <span className="text-muted">
        {label} <span className="text-primary">{formatAmount(value)}</span>
      </span>
      <button
        type="button"
        onClick={() => {
          setText(String(value));
          setEditing(true);
        }}
        className="text-accent hover:underline"
      >
        {corrected ? 'Change' : 'Correct'}
      </button>
      {corrected && (
        <button type="button" disabled={disabled} onClick={() => onSave(null)} className="text-muted hover:text-primary">
          Use tracked total
        </button>
      )}
    </div>
  );
}
