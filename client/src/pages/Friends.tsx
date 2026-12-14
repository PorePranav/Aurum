import { useState, type FormEvent } from 'react';
import { HiChevronDown, HiChevronUp } from 'react-icons/hi2';

import {
  useCreateFriend,
  useFriends,
  useFriendShares,
  useSettleFriend,
  useUpdateShare,
} from '../features/friends/useFriends';
import PageLayout from '../styles/PageLayout';
import SpinnerMini from '../ui/SpinnerMini';
import type { Friend } from '../types/types';
import { formatAmount, formatAmountRounded, formatDate } from '../utils/dates';

const inputClass = `
  w-full rounded-2xl border border-border bg-elevated px-4 py-3 text-primary
  outline-none transition-all placeholder:text-muted focus:border-accent
`;

function FriendShares({ friend, status }: { friend: Friend; status: 'open' | 'settled' }) {
  const { shares, isPending } = useFriendShares(friend.id, status);
  const { updateShare, isUpdating } = useUpdateShare();

  if (isPending) return <SpinnerMini />;
  if (!shares.length)
    return (
      <p className="py-2 text-sm text-muted">
        {status === 'open' ? `${friend.name} doesn't owe you anything.` : 'Nothing paid back yet.'}
      </p>
    );

  return (
    <ul className="divide-y divide-border">
      {shares.map((s) => (
        <li key={s.id} className="flex items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="truncate text-primary">{s.expense.item}</p>
            <p className="mt-0.5 text-xs text-muted">
              {formatDate(s.expense.date)} · {s.expense.paidTo}
              {s.expense.totalAmount !== null && ` · ${formatAmountRounded(Number(s.expense.totalAmount))} bill`}
              {s.settledAt && ` · paid back ${formatDate(s.settledAt)}`}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="font-semibold text-primary">{formatAmount(s.amount)}</span>
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => updateShare({ shareId: s.id, settled: status === 'open' })}
              className="rounded-xl border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent/40 hover:text-primary disabled:opacity-60 sm:text-sm"
            >
              {status === 'open' ? 'Mark paid' : 'Undo'}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function FriendCard({ friend }: { friend: Friend }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'open' | 'settled'>('open');
  const { settleFriend, isSettling } = useSettleFriend();

  return (
    <div className="rounded-3xl border border-border bg-surface px-4 py-4 sm:px-6 sm:py-5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-primary">{friend.name}</p>
          <p className="text-sm text-muted">
            {friend.owes > 0
              ? `Owes you for ${friend.openCount} ${friend.openCount === 1 ? 'bill' : 'bills'}`
              : 'All settled'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={`text-lg font-semibold sm:text-xl ${friend.owes > 0 ? 'text-accent' : 'text-muted'}`}>
            {formatAmount(friend.owes)}
          </span>
          {open ? (
            <HiChevronUp className="h-5 w-5 text-muted" aria-hidden="true" />
          ) : (
            <HiChevronDown className="h-5 w-5 text-muted" aria-hidden="true" />
          )}
        </div>
      </button>

      {open && (
        <div className="mt-4 border-t border-border pt-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-border bg-elevated p-1 text-sm">
              {(['open', 'settled'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  aria-pressed={tab === t}
                  className={`rounded-lg px-3 py-1.5 ${tab === t ? 'bg-accent/20 text-primary' : 'text-muted hover:text-primary'}`}
                >
                  {t === 'open' ? 'Still owes' : 'Paid back'}
                </button>
              ))}
            </div>
            {tab === 'open' && friend.owes > 0 && (
              <button
                type="button"
                disabled={isSettling}
                onClick={() => settleFriend({ friendId: friend.id, name: friend.name })}
                className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {isSettling ? 'Settling...' : `Settle all ${formatAmountRounded(friend.owes)}`}
              </button>
            )}
          </div>
          <FriendShares friend={friend} status={tab} />
        </div>
      )}
    </div>
  );
}

export default function Friends() {
  const { friends, totalOwed, isPending, error } = useFriends();
  const { createFriend, isCreating } = useCreateFriend();
  const [name, setName] = useState('');

  function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    createFriend(name.trim(), { onSuccess: () => setName('') });
  }

  const sorted = [...friends].sort((a, b) => b.owes - a.owes || a.name.localeCompare(b.name));

  return (
    <PageLayout>
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-3xl font-semibold tracking-wide text-primary sm:text-4xl">Friends</h1>
          <p className="mt-2 text-muted">Who owes you for bills you paid and split.</p>
        </div>

        {isPending ? (
          <SpinnerMini />
        ) : error ? (
          <p className="text-danger">Could not load friends: {error.message}</p>
        ) : (
          <div className="space-y-4 sm:space-y-6">
            <div className="rounded-3xl border border-border bg-surface px-5 py-5 sm:px-6">
              <p className="text-sm text-muted">Friends owe you</p>
              <p className="mt-1 text-3xl font-semibold text-accent">{formatAmount(totalOwed)}</p>
              <p className="mt-1 text-sm text-muted">
                To split a bill, turn on “split this bill” when you add an expense.
              </p>
            </div>

            <form onSubmit={handleAdd} className="flex gap-3">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Add a friend, e.g. Rohan"
                maxLength={40}
                aria-label="New friend's name"
                className={inputClass}
              />
              <button
                type="submit"
                disabled={isCreating || !name.trim()}
                className="shrink-0 rounded-2xl bg-accent px-5 py-3 font-semibold transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {isCreating ? 'Adding...' : 'Add'}
              </button>
            </form>

            <div className="flex flex-col gap-3 sm:gap-4">
              {sorted.map((f) => (
                <FriendCard key={f.id} friend={f} />
              ))}
              {!sorted.length && <p className="text-muted">No friends added yet.</p>}
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  );
}
