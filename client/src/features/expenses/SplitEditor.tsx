import { useState } from 'react';
import { HiCheck, HiPlus } from 'react-icons/hi2';

import { useCreateFriend, useFriends } from '../friends/useFriends';
import { formatAmount } from '../../utils/dates';
import type { SplitResult, SplitState } from '../../utils/split';

type SplitEditorProps = {
  state: SplitState;
  onChange: (next: SplitState) => void;
  result: SplitResult;
  total: number;
};

const chip = (on: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
    on
      ? 'border-accent bg-accent/15 text-primary'
      : 'border-border bg-elevated text-muted hover:text-primary'
  }`;

const smallInput = `
  w-full rounded-xl border border-border bg-elevated px-3 py-2 text-primary
  outline-none transition-all placeholder:text-muted focus:border-accent
`;

export default function SplitEditor({ state, onChange, result, total }: SplitEditorProps) {
  const { friends, isPending } = useFriends();
  const { createFriend, isCreating } = useCreateFriend();
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);

  const toggle = (id: string) =>
    onChange({
      ...state,
      friendIds: state.friendIds.includes(id)
        ? state.friendIds.filter((f) => f !== id)
        : [...state.friendIds, id],
    });

  function addFriend(e?: { preventDefault: () => void }) {
    e?.preventDefault();
    const name = newName.trim();
    if (!name) return;
    createFriend(name, {
      onSuccess: (friend) => {
        setNewName('');
        setAdding(false);
        onChange({ ...state, friendIds: [...state.friendIds, friend.id] });
      },
    });
  }

  const nameOf = (id: string) => friends.find((f) => f.id === id)?.name ?? '…';

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-base/40 p-4">
      <div>
        <p className="mb-2 text-sm font-medium text-muted">Split with</p>
        <div className="flex flex-wrap gap-2">
          {isPending && <span className="text-sm text-muted">Loading friends...</span>}
          {friends.map((f) => {
            const on = state.friendIds.includes(f.id);
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => toggle(f.id)}
                className={chip(on)}
                aria-pressed={on}
              >
                {on && <HiCheck className="h-4 w-4 text-accent" aria-hidden="true" />}
                {f.name}
              </button>
            );
          })}

          {adding ? (
            <span className="inline-flex items-center gap-2">
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addFriend(e);
                  if (e.key === 'Escape') setAdding(false);
                }}
                placeholder="Name"
                maxLength={40}
                aria-label="New friend's name"
                className={`${smallInput} w-32`}
              />
              <button
                type="button"
                onClick={() => addFriend()}
                disabled={isCreating || !newName.trim()}
                className="rounded-full bg-accent px-3 py-1.5 text-sm font-semibold disabled:opacity-60"
              >
                {isCreating ? 'Adding...' : 'Add'}
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setAdding(true)} className={chip(false)}>
              <HiPlus className="h-4 w-4" aria-hidden="true" />
              New person
            </button>
          )}
        </div>
      </div>

      <div className="inline-flex rounded-xl border border-border bg-elevated p-1 text-sm" role="group">
        {(['equal', 'custom'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => onChange({ ...state, mode })}
            aria-pressed={state.mode === mode}
            className={`rounded-lg px-3 py-1.5 transition-colors ${
              state.mode === mode ? 'bg-accent/20 text-primary' : 'text-muted hover:text-primary'
            }`}
          >
            {mode === 'equal' ? 'Split equally' : 'Custom amounts'}
          </button>
        ))}
      </div>

      {state.friendIds.length > 0 && (
        <ul className="space-y-2 text-sm">
          {state.friendIds.map((id) => {
            const share = result.shares.find((s) => s.friendId === id);
            return (
              <li
                key={id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-elevated/60 px-3 py-2"
              >
                <span className="min-w-0 truncate text-primary">
                  <span className="font-medium">{nameOf(id)}</span>{' '}
                  <span className="text-muted">owes</span>
                </span>
                {state.mode === 'equal' ? (
                  <span className="font-semibold text-accent">
                    {formatAmount(share?.amount ?? 0)}
                  </span>
                ) : (
                  <label className="flex w-32 shrink-0 items-center gap-1 rounded-lg border border-border bg-base/60 px-2.5 py-1.5 transition-colors focus-within:border-accent">
                    <span className="text-muted" aria-hidden="true">
                      ₹
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      step="0.01"
                      value={state.custom[id] ?? ''}
                      onChange={(e) =>
                        onChange({ ...state, custom: { ...state.custom, [id]: e.target.value } })
                      }
                      onWheel={(e) => e.currentTarget.blur()}
                      placeholder="0.00"
                      aria-label={`${nameOf(id)} owes`}
                      className="w-full min-w-0 bg-transparent text-right font-medium text-primary outline-none placeholder:text-muted"
                    />
                  </label>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="border-t border-border pt-3 text-sm">
        {result.error ? (
          <p className="text-danger">{result.error}</p>
        ) : (
          <p className="text-muted">
            Your share is{' '}
            <span className="font-semibold text-accent">{formatAmount(result.myShare)}</span> of{' '}
            {formatAmount(total)}
          </p>
        )}
      </div>
    </div>
  );
}
